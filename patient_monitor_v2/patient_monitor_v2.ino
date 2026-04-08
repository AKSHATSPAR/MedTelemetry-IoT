/*
 * ============================================================
 *  SMART GERIATRIC PATIENT TELEMETRY MONITOR  v2.0
 *  Based on working v1 code — minimal changes to preserve
 *  heart rate detection stability.
 *
 *  Changes from v1:
 *  [1] Non-blocking fall alert (delay(3000) removed)
 *  [2] Two-phase fall detection FSM
 *  [3] Clinical thresholds on OLED
 *  [4] WiFi watchdog
 *  [5] HTTP error logging
 * ============================================================
 */

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>
#include <math.h>

// --- MAX30102 Heart Rate Libraries ---
#include "MAX30105.h"
#include "heartRate.h"

// --- Wi-Fi & ThingSpeak Credentials ---
const char* ssid = "OnePlus Nord CE 3 Lite 5G";
const char* password = "87654321";
String apiKey = "V88BHD4PNCDGZORW";
const char* server = "http://api.thingspeak.com/update";

// --- Pin Definitions ---
#define DHTPIN D4
#define BUZZER_PIN D5
#define RED_LED D7

// --- OLED Setup ---
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

// --- DHT11 Setup ---
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

// --- MPU6050 & MAX30102 Setup ---
const int MPU_ADDR = 0x68;
MAX30105 particleSensor;

// --- Heart Rate Variables (IDENTICAL to v1) ---
const byte RATE_SIZE = 4;
byte rates[RATE_SIZE]; 
byte rateSpot = 0;
long lastBeat = 0; 
float beatsPerMinute;
int beatAvg = 0;

// --- Timing Variables (IDENTICAL to v1) ---
unsigned long previousMillisDHT = 0;
const long intervalDHT = 2000; 

unsigned long previousMillisCloud = 0;
const long intervalCloud = 20000; 

unsigned long previousMillisDisplay = 0;
const long intervalDisplay = 500;

float temp = 0.0;
float hum = 0.0;

// --- v2 ADDITION: Fall Detection State Machine ---
enum FallState { FALL_IDLE, FREEFALL_SUSPECTED, FALL_CONFIRMED };
FallState fallFSM = FALL_IDLE;
unsigned long ffStartTime = 0;

const float FREEFALL_G_THRESHOLD = 0.40;
const float IMPACT_G_THRESHOLD   = 2.00;
const unsigned long FREEFALL_WINDOW = 500;

bool fallDetected = false;
int fallFlagForCloud = 0; 

// --- v2 ADDITION: Non-blocking fall alert timer ---
bool showingFallAlert = false;
unsigned long fallAlertStartTime = 0;
const unsigned long FALL_ALERT_DISPLAY_MS = 3000;

// --- v2 ADDITION: WiFi watchdog timer ---
unsigned long previousMillisWifi = 0;
const long intervalWifiCheck = 30000;

// --- v2 ADDITION: Clinical alert rotation ---
unsigned long previousMillisAlertRot = 0;
const long intervalAlertRot = 2500;
int currentAlertIndex = 0;


// ============================================================
//  v2 FUNCTION: WiFi Watchdog
// ============================================================
void checkAndReconnectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.println(F("[WiFi] Reconnecting..."));
  WiFi.disconnect();
  WiFi.begin(ssid, password);
  unsigned long t = millis();
  while (WiFi.status() != WL_CONNECTED && (millis() - t < 10000)) {
    delay(200);
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(F("[WiFi] Reconnected!"));
  } else {
    Serial.println(F("[WiFi] Failed. Will retry."));
  }
}


// ============================================================
//  v2 FUNCTION: Two-Phase Fall State Machine
// ============================================================
void processFallFSM(float totalG) {
  unsigned long now = millis();
  
  switch (fallFSM) {
    case FALL_IDLE:
      if (totalG < FREEFALL_G_THRESHOLD) {
        fallFSM = FREEFALL_SUSPECTED;
        ffStartTime = now;
        Serial.println(F("[Fall] Free-fall suspected"));
      }
      break;

    case FREEFALL_SUSPECTED:
      if (totalG > IMPACT_G_THRESHOLD) {
        // Confirmed: free-fall followed by impact
        fallFSM = FALL_CONFIRMED;
        fallDetected = true;
        fallFlagForCloud = 1;
        showingFallAlert = true;
        fallAlertStartTime = now;
        digitalWrite(RED_LED, HIGH);
        digitalWrite(BUZZER_PIN, HIGH);      // Active buzzer (if 3.3V compatible)
        tone(BUZZER_PIN, 2000, 1500);        // Passive buzzer: 2kHz tone for 1.5s
        Serial.println(F("[Fall] *** FALL CONFIRMED ***"));
      } else if (now - ffStartTime > FREEFALL_WINDOW) {
        // Timeout — false positive
        fallFSM = FALL_IDLE;
      }
      break;

    case FALL_CONFIRMED:
      if (now - fallAlertStartTime > FALL_ALERT_DISPLAY_MS + 1000) {
        fallFSM = FALL_IDLE;
        fallDetected = false;
        digitalWrite(RED_LED, LOW);
      }
      break;
  }
}


// ============================================================
//  SETUP  (Same structure as v1)
// ============================================================
void setup() {
  Serial.begin(115200);
  delay(1000); 

  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  digitalWrite(RED_LED, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  // Start I2C explicitly
  Wire.begin(D2, D1); 
  
  // Init DHT
  dht.begin();

  // Init OLED
  if(!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println(F("OLED failed"));
    for(;;);
  }

  // Wake up MPU6050
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B); 
  Wire.write(0);    
  Wire.endTransmission(true);

  // Init MAX30102 Heart Sensor
  if (!particleSensor.begin(Wire, I2C_SPEED_STANDARD)) {
    Serial.println(F("MAX30102 failed"));
  } else {
    particleSensor.setup(); 
    particleSensor.setPulseAmplitudeRed(0x0A);
    particleSensor.setPulseAmplitudeGreen(0); 
  }

  // CONNECT TO WI-FI
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 10);
  display.println(F("Connecting to Wi-Fi:"));
  display.println(ssid);
  display.display();

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
  
  display.setCursor(0, 40);
  display.println(F("Wi-Fi CONNECTED!"));
  display.display();
  delay(2000);
  
  temp = dht.readTemperature();
  hum = dht.readHumidity();

  Serial.println(F("[BOOT] Patient Monitor v2 ready."));
}


// ============================================================
//  MAIN LOOP
//  Structure is IDENTICAL to v1 — same ordering, same timing.
//  Only the fall detection and display sections are enhanced.
// ============================================================
void loop() {
  unsigned long currentMillis = millis();

  // ===============================================
  // 1. CONSTANTLY READ HEART RATE SENSOR
  //    (This block is UNCHANGED from v1)
  // ===============================================
  long irValue = particleSensor.getIR();
  
  if (checkForBeat(irValue) == true) {
    // We sensed a beat!
    long delta = millis() - lastBeat;
    lastBeat = millis();

    beatsPerMinute = 60 / (delta / 1000.0);

    if (beatsPerMinute < 255 && beatsPerMinute > 20) {
      rates[rateSpot++] = (byte)beatsPerMinute; 
      rateSpot %= RATE_SIZE;

      // Take average of readings
      beatAvg = 0;
      for (byte x = 0 ; x < RATE_SIZE ; x++) beatAvg += rates[x];
      beatAvg /= RATE_SIZE;
    }
  }

  // If no finger is on the sensor, reset BPM to 0
  if (irValue < 50000) {
    beatAvg = 0;
  }

  // ===============================================
  // 2. READ MOTION SENSOR
  //    (Same I2C read as v1, but feeds into FSM)
  // ===============================================
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); 
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 6, true);
  
  if (Wire.available() == 6) {
    int16_t AcX = Wire.read() << 8 | Wire.read();
    int16_t AcY = Wire.read() << 8 | Wire.read();
    int16_t AcZ = Wire.read() << 8 | Wire.read();

    float gX = AcX / 16384.0;
    float gY = AcY / 16384.0;
    float gZ = AcZ / 16384.0;

    float totalG = sqrt((gX * gX) + (gY * gY) + (gZ * gZ));

    // v2: Use two-phase FSM instead of simple threshold
    processFallFSM(totalG);
  }

  // ===============================================
  // 3. READ ENVIRONMENT (Every 2 Secs)
  //    (UNCHANGED from v1)
  // ===============================================
  if (currentMillis - previousMillisDHT >= intervalDHT) {
    previousMillisDHT = currentMillis;
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (!isnan(t) && !isnan(h)) {
      temp = t;
      hum = h;
    }
  }

  // ===============================================
  // 4. UPLOAD TO THINGSPEAK (Every 20 Secs)
  //    (Same as v1 but with error logging)
  // ===============================================
  if (currentMillis - previousMillisCloud >= intervalCloud) {
    previousMillisCloud = currentMillis;

    // v2: WiFi watchdog
    checkAndReconnectWiFi();

    if(WiFi.status() == WL_CONNECTED){
      WiFiClient client;
      HTTPClient http;
      
      String url = String(server) + "?api_key=" + apiKey + 
                   "&field1=" + String(temp) + 
                   "&field2=" + String(hum) + 
                   "&field3=" + String(fallFlagForCloud) +
                   "&field4=" + String(beatAvg);

      http.begin(client, url);
      int httpCode = http.GET();
      http.end(); 

      // v2: Log result
      if (httpCode > 0) {
        Serial.print(F("[Cloud] OK - Entry #"));
        Serial.println(httpCode);
      } else {
        Serial.println(F("[Cloud] Upload failed!"));
      }

      fallFlagForCloud = 0; 
    }
  }

  // ===============================================
  // 5. UPDATE OLED DISPLAY (Every 500ms)
  //    v2: Non-blocking fall alert + clinical thresholds
  // ===============================================
  if (currentMillis - previousMillisDisplay >= intervalDisplay) {
    previousMillisDisplay = currentMillis;
    
    display.clearDisplay();
    display.setCursor(0, 0);
    
    // --- FALL ALERT MODE (non-blocking, replaces delay(3000)) ---
    if (showingFallAlert) {
      display.setTextSize(2);
      display.setCursor(10, 8);
      display.println(F(" FALL "));
      display.setCursor(0, 28);
      display.println(F("DETECTED!"));
      display.drawRect(0, 0, 128, 50, SSD1306_WHITE);
      display.setTextSize(1);
      display.setCursor(10, 54);
      display.println(F("Alerting cloud..."));
      display.display();

      // Auto-clear after 3 seconds (NO delay()!)
      if (currentMillis - fallAlertStartTime >= FALL_ALERT_DISPLAY_MS) {
        showingFallAlert = false;
        digitalWrite(RED_LED, LOW);
      }
    }
    // --- NORMAL DASHBOARD MODE ---
    else {
      // Row 1: Temp & Humidity + WiFi indicator
      display.setTextSize(1);
      display.print(F("T:"));
      display.print(temp, 1);
      display.print(F("C H:"));
      display.print(hum, 0);
      display.print(F("% "));
      
      // WiFi signal bars
      if (WiFi.status() == WL_CONNECTED) {
        int rssi = WiFi.RSSI();
        if      (rssi > -60) display.print(F("[===]"));
        else if (rssi > -75) display.print(F("[== ]"));
        else                 display.print(F("[=  ]"));
      } else {
        display.print(F("[ X ]"));
      }
      
      display.drawLine(0, 10, 128, 10, SSD1306_WHITE);
      
      // Row 2: Heart Rate (large)
      display.setCursor(0, 14);
      display.setTextSize(2);
      display.print(F("HR: "));
      
      if (beatAvg == 0) {
        display.println(F("---"));
      } else {
        display.print(beatAvg);
        display.println(F(" BPM"));
      }

      display.drawLine(0, 34, 128, 34, SSD1306_WHITE);

      // Row 3: Status with clinical thresholds
      display.setCursor(0, 38);
      display.setTextSize(1);
      
      // v2: Clinical alert evaluation
      if (beatAvg > 0 && beatAvg < 50) {
        display.println(F("!! LOW HR-BRADYCARDIA"));
      } else if (beatAvg > 120) {
        display.println(F("!! HIGH HR-TACHYCARDIA"));
      } else if (temp > 0 && temp < 35.0) {
        display.println(F("!! HYPOTHERMIA RISK !!"));
      } else if (temp >= 38.0 && hum >= 70.0) {
        display.println(F("!! HEATSTROKE RISK !!"));
      } else {
        display.println(F("STATUS: OK"));
      }

      // Row 4: Last cloud sync time
      display.setCursor(0, 52);
      display.setTextSize(1);
      display.print(F("Sync: "));
      unsigned long secAgo = (currentMillis - previousMillisCloud) / 1000;
      display.print(secAgo);
      display.print(F("s ago"));

      display.display();
    }
  }
}
