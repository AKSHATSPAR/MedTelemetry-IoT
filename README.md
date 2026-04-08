# MedTelemetry — IoT Geriatric Health Monitor

A low-cost IoT platform for geriatric patient monitoring with two-phase fall detection, multi-layer emergency alerts, and privacy-preserving data handling.

## System Architecture

| Component | Technology | Purpose |
|---|---|---|
| Sensor Node | ESP8266 + MAX30102, MPU6050, DHT11, SSD1306 | Vital sign sensing & fall detection |
| Cloud | ThingSpeak + Firebase Auth + Firestore | Telemetry storage & user management |
| Web Dashboard | Vanilla HTML/CSS/JS + Chart.js | Real-time monitoring & fall alerts |
| Mobile App | React Native (Expo SDK 54) | Android app with auto-dial emergency |
| SMS Webhook | Vercel Serverless + Twilio | Server-side SMS notifications |

## Features

- **Two-phase fall detection** — FSM requires free-fall (<0.40g) followed by impact (>2.00g) within 500ms
- **Heart rate monitoring** — MAX30102 with 4-sample rolling average and no-finger detection
- **Multi-layer alerts** — Buzzer → OLED → Web alarm → Mobile alarm + auto-dial → SMS
- **Privacy by design** — Only 4 numeric values collected; per-user Firestore isolation
- **30-second auto-dial** — Mobile app counts down then dials emergency contact automatically

## Hardware (INR 930 total)

- NodeMCU v3 (ESP8266) — ₹280
- MAX30102 Pulse Oximeter — ₹180
- MPU6050 Accelerometer — ₹90
- DHT11 Temp/Humidity — ₹60
- SSD1306 OLED 128×64 — ₹200
- Passive Buzzer — ₹20
- Breadboard + Jumpers — ₹100

## Project Structure

```
EMBEDDED_PROJECT/
├── patient_monitor_v2/        # Arduino firmware (ESP8266)
│   └── patient_monitor_v2.ino
├── web_dashboard/             # Vercel-hosted web dashboard
│   ├── index.html             # Login page
│   ├── dashboard.html         # Real-time vitals
│   ├── contacts.html          # Emergency contacts
│   ├── history.html           # Fall event history
│   ├── css/styles.css
│   ├── js/
│   │   ├── firebase-config.js
│   │   └── auth.js
│   └── api/fall-alert.js      # Twilio SMS webhook
├── mobile_app/                # React Native (Expo) Android app
│   ├── App.js
│   ├── screens/
│   │   ├── LoginScreen.js
│   │   ├── DashboardScreen.js
│   │   ├── ContactsScreen.js
│   │   └── HistoryScreen.js
│   └── services/firebase.js
└── medtelemetry_ieee.tex      # IEEE conference paper (LaTeX)
```

## Team

- **Sanjith S** (23BCE0695)
- **Sohan Manna** (23BCT0002)
- **Akshat Sparsh** (23BDS0149)
- **Anuprakash Dubey** (23BDS0162)

School of Computer Science and Engineering, VIT Vellore
