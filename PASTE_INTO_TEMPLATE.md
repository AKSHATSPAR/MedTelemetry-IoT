# IEEE PAPER — CORRECTED FINAL (Paste into Report template.docx)

---

## TITLE
MedTelemetry: A Low-Cost IoT Platform for Geriatric Patient Monitoring, Fall Detection, and Privacy-Preserving Emergency Response

---

## AUTHOR BLOCKS

Box 1 (top-left):
Sanjith S
School of Computer Science and Engineering
Vellore Institute of Technology
Vellore, Tamil Nadu, India
23BCE0695

Box 2 (top-right):
Sohan Manna
School of Computer Science and Engineering
Vellore Institute of Technology
Vellore, Tamil Nadu, India
23BCT0002

Box 3 (bottom-left):
Akshat Sparsh
School of Computer Science and Engineering
Vellore Institute of Technology
Vellore, Tamil Nadu, India
23BDS0149

Box 4 (bottom-right):
Anuprakash Dubey
School of Computer Science and Engineering
Vellore Institute of Technology
Vellore, Tamil Nadu, India
23BDS0162

---

## ABSTRACT

Falls remain a persistent cause of hospitalization and death among adults aged 65 and above, yet most existing monitoring solutions are either too expensive for widespread adoption or too simplistic in their alert delivery to be genuinely useful. This paper describes MedTelemetry, a patient telemetry platform assembled from commodity components totaling ₹930 in hardware cost. The system uses an ESP8266 microcontroller to read heart rate from a MAX30102 sensor, temperature and humidity from a DHT11, and three-axis acceleration from an MPU6050. We implemented a two-phase fall detection algorithm structured as a Finite State Machine: a fall is only confirmed when a measured free-fall phase (total acceleration dropping below 0.40g) is followed by an impact phase (exceeding 2.00g) within a 500 ms window. This sequential requirement, rather than a single amplitude check, rejected 14 out of 15 non-fall impact events in our testing—giving roughly a 7% false positive rate under simulated conditions. Data is uploaded to ThingSpeak every 20 seconds and consumed by a web dashboard and a standalone Android application. The Android app introduces a feature we consider essential for real deployment: a 30-second countdown that, absent acknowledgment, automatically opens the phone dialer with the caregiver's number pre-filled. Server-side SMS notifications fire independently through a Vercel-hosted Twilio webhook. On the privacy front, the system collects only four numeric values per upload—no names, no GPS coordinates, no images—and enforces per-user data isolation in Firebase Firestore with server-side credential storage for upstream services.

---

## KEYWORDS

IoT, fall detection, geriatric monitoring, ESP8266, accelerometer, ThingSpeak, Firebase, React Native, data privacy, edge computing

---

## I. INTRODUCTION

About one in three people over 65 will fall at least once in any given year [1]. Many of these falls happen in bathrooms, during night-time trips, or when getting out of a chair—settings where no caregiver is present and the patient may not be able to reach a phone. The time between the fall and when help arrives often determines the medical outcome.

We built MedTelemetry to address a specific version of this problem: monitoring an elderly patient at home using hardware that costs less than ₹1,500 and requires nothing beyond a household WiFi connection. That budget constraint removed commercial platforms from consideration. Consumer wearables like the Apple Watch detect falls competently, but at a price point of ₹30,000 or more they remain out of reach for a large portion of potential users in India and similar markets.

Our approach has three defining characteristics. First, the device reads sensors continuously—heart rate is sampled on every iteration of the firmware's main loop (roughly once per millisecond at 80 MHz), while temperature and humidity are polled every two seconds—and pushes four numeric values to a cloud endpoint every twenty seconds. Second, fall detection uses a two-phase state machine rather than a single threshold. A single high-g reading could be someone setting the device down firmly on a table; our algorithm requires that such a high-g reading is preceded by a brief period of near-weightlessness, which is physically characteristic of an uncontrolled descent. Third, the alert pipeline is layered: the device activates a local buzzer immediately, the mobile application triggers a full-screen alarm with auto-dial capability, and a server-side function sends SMS notifications to registered contacts independently of whether any application is running.

Privacy considerations are woven into the design, not bolted on afterward. We collect no identifying information on the device—just heart rate, temperature, humidity, and a binary fall flag. Each user's emergency contacts and alert history are isolated under their authenticated Firebase UID. Upstream service credentials live in server-side environment variables and never appear in client-distributed code.

The paper is organized as follows. Section II covers related work. Section III describes the system architecture. Section IV discusses implementation specifics and a notable debugging episode. Section V presents the fall detection algorithm in detail. Section VI analyzes data privacy. Section VII reports what we observed during testing, and Section VIII concludes.

---

## II. RELATED WORK

Research on accelerometer-based fall detection has produced a substantial body of work over the past fifteen years, but three limitations recur across the literature.

The first concerns detection methodology. Bourke et al. [2] demonstrated that straightforward threshold-based detection on a single tri-axial accelerometer can achieve sensitivity above 95% under laboratory conditions. Those experiments, however, used controlled setups where subjects performed scripted falls and carefully defined activities of daily living. When deployed outside controlled settings, single-threshold approaches begin to misclassify vigorous normal activities—sitting down quickly, catching a stumble, or even placing the device down on a hard surface—as falls. Kangas et al. [3] took a different approach, evaluating algorithms that decompose a fall into physically distinct sub-events: the pre-fall ballistic phase and the post-impact response. Their results showed that this decomposition reduced false positives measurably, with waist-mounted sensor placement yielding the best discrimination. Our FSM is built on the same principle, though we chose our specific thresholds through empirical testing on our hardware rather than borrowing values from the literature, because we found that the MPU6050's sensitivity characteristics differ noticeably from the research-grade inertial measurement units used in those studies.

The second limitation involves alert delivery. Igual et al. [4] surveyed the state of fall detection systems and noted that most rely on push notifications or internet-dependent messaging to deliver alerts. Push notifications work only when the recipient's phone has a data connection and the operating system has not suspended the notification service—neither of which is a safe assumption. Our mobile application avoids this dependency entirely. The alarm runs inside the application's polling loop, and the emergency call is dispatched through the operating system's native telephony stack, which operates below the application layer.

The third concerns data privacy. Ukil et al. [5] emphasized the importance of anomaly detection in IoT health analytics and discussed proactive health monitoring, but their work (like most in the space) did not address data isolation or credential management in the deployed system. We found relatively few published IoT health monitoring systems that describe their data access control model in any detail. Our implementation separates API keys by permission level (read versus write), namespaces all stored data by user identity, and keeps upstream credentials exclusively on the server side.

---

## III. SYSTEM ARCHITECTURE

The system consists of four components. They interact only through standard internet protocols—HTTP, HTTPS, and Firebase's real-time SDK—so any component can be replaced without affecting the others.

**A. Sensor Node Hardware**

The core processor is an ESP8266 on a NodeMCU v3 development board. We chose NodeMCU because its built-in USB-serial bridge allows firmware flashing without a separate programmer, which matters for a student project where not everyone has a dedicated FTDI adapter.

Four sensors connect to this board. The MAX30102 heart rate and pulse oximetry sensor attaches via the I2C bus on pins SDA=D2 and SCL=D1. We use the SparkFun MAX3010x Arduino library, which provides a checkForBeat() function that detects individual heartbeats from the raw infrared signal. We maintain a four-sample rolling average (we tried eight and found it too sluggish in tracking actual heart rate changes; four was a reasonable compromise). When the raw IR channel reads below 50,000 ADU—which indicates no finger is placed on the sensor—we report heart rate as zero rather than propagating whatever noisy signal the sensor happens to produce.

The MPU6050 accelerometer/gyroscope shares the I2C bus at address 0x68. We read only the three accelerometer registers (0x3B through 0x40, six bytes total) and compute scalar magnitude. We tried incorporating gyroscope data early in development, but the additional six bytes of I2C traffic per read did not improve fall detection accuracy in any of our informal tests, and the computational overhead—while small—was unnecessary.

The DHT11 temperature and humidity sensor connects to GPIO D4 as a single-wire device. It is polled every 2,000 milliseconds. Occasionally the DHT11 returns NaN values, particularly during electrical noise events on the breadboard; these readings are silently discarded, and the previous valid measurement is retained.

An SSD1306 OLED display (128 by 64 pixels) joins the I2C bus at address 0x3C. It refreshes every 500 milliseconds with current readings, WiFi signal strength bars (rendered as [===], [== ], or [=  ] depending on RSSI level), and a seconds-since-last-sync counter.

A passive buzzer on GPIO D5 provides the immediate local alarm on fall detection — a 2 kHz tone lasting 1.5 seconds.

**B. Cloud Data Layer**

The firmware uploads data to ThingSpeak via an HTTP GET request to api.thingspeak.com/update every 20 seconds. Four fields are populated: field1 is temperature in Celsius, field2 is relative humidity as a percentage, field3 is the fall flag (0 or 1), and field4 is heart rate in BPM.

We deliberately chose HTTP rather than HTTPS for the device-to-ThingSpeak link. The ESP8266's TLS implementation allocates roughly 40 KB of heap per SSL connection, and we observed intermittent memory-related crashes during continuous operation when using HTTPS. Since the data being transmitted is four numeric values with no personally identifying content, we judged the tradeoff acceptable.

The ThingSpeak write API key is embedded in the firmware binary and has no read permission—even if the compiled binary were extracted, it could not be used to read other users' data. A separate read-only key is used in the client applications.

ThingSpeak's React feature fires a webhook POST to our Vercel endpoint whenever field3 exceeds zero. This is an entirely server-side mechanism that operates independently of any running application.

Firebase provides two services. Firebase Authentication handles user identity (email/password or Google OAuth). Firestore stores emergency contacts and alert history, namespaced under users/{uid}/ so that each authenticated user's data is isolated from every other user's.

**C. Web Dashboard**

The dashboard is a static multi-page site hosted on Vercel. Pages are plain HTML, CSS, and JavaScript—no build step, no framework. Each protected page imports an auth.js module that checks authentication via Firebase's onAuthStateChanged listener; unauthenticated sessions redirect to the login page before any API call is made.

Vitals are polled from ThingSpeak every 15 seconds using setInterval. Chart.js renders the last 30 data points as line charts with gradient fills. When field3 equals 1, the dashboard flashes the screen red using CSS animation, plays a multi-tone alarm through the Web Audio API, and logs the fall event to Firestore with a server-generated timestamp.

**D. Mobile Application**

The Android app was built with React Native (Expo SDK 54) and compiled into a standalone APK using Expo Application Services cloud builds. Cloud compilation eliminated the need for Android Studio on any team member's machine—a genuine convenience for a four-person student team.

The behavioral difference that matters most, compared to the web dashboard, is the emergency auto-call pipeline described in Section IV-B.

---

## IV. IMPLEMENTATION DETAILS

**A. Non-Blocking Firmware Loop**

Many embedded health monitoring projects use delay() calls to space out sensor reads and display updates. This blocks the processor: during a delay(2000) for DHT11 sampling, the heart rate sensor goes unread and heartbeats are missed. We structured the firmware so that every timed operation uses a non-blocking comparison:

    if (currentMillis - previousMillis >= interval) {
        previousMillis = currentMillis;
        // do the thing
    }

Heart rate detection runs on every single iteration of the main loop—approximately once per millisecond given our 80 MHz clock and I2C overhead. DHT11 polls happen every 2,000 ms, OLED updates every 500 ms, and cloud uploads every 20,000 ms, each on independent timers. The result is that BPM computation has sub-millisecond responsiveness to cardiac events while expensive network operations occur only when their timers expire.

The WiFi watchdog runs inline with the upload path. Before constructing the HTTP request, the firmware checks WiFi.status(). If the connection is down, it calls WiFi.begin() with a blocking reconnection attempt capped at 10 seconds. This means one upload cycle could take up to 10 extra seconds in the worst case after a network dropout, which we considered a reasonable tradeoff against running a background reconnection task on the ESP8266's single-threaded architecture.

**B. Mobile Fall Alarm and the Stale Closure Issue**

When the mobile application's polling function detects field3=1 and the previous reading was field3=0—indicating the leading edge of a new fall event, not a continuation—it calls startFallAlarm(). This function does four things simultaneously: shows a full-screen red Modal, plays a looping alarm sound using the expo-av library (configured with playsInSilentModeIOS: true to bypass the device's silent mode), starts a repeating vibration pattern of [0, 800, 400, 800, 400, 800] milliseconds, and begins a pulsing scale animation on a warning icon (oscillating between 1.0 and 1.15 scale at 400 ms intervals).

A 30-second countdown begins. If the caregiver taps "I'M OKAY—Dismiss," everything stops. If no input occurs, autoCallEmergency() runs, which opens the device's native phone dialer with the registered emergency contact's number using Linking.openURL('tel:...').

This function was the source of our longest debugging session. In our initial code, autoCallEmergency referenced the primaryContact state variable directly. React's closure mechanism captures state values at the time the component renders, not at the time the closure executes. The startFallAlarm closure was created at component mount—before the Firestore query that loads the emergency contact had returned—so primaryContact was permanently null inside the function, even after becoming non-null in React state.

The fix was to maintain a useRef (contactRef) alongside the state variable, updating contactRef.current synchronously whenever the contact state changes. The autoCallEmergency function reads contactRef.current at execution time, which always reflects the latest value. This is a documented React pattern, but it is easy to overlook when the function calling the ref is invoked asynchronously thirty seconds after the triggering event.

**C. Server-Side SMS Webhook**

The Vercel serverless function at /api/fall-alert is a Node.js handler that reads four environment variables (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, EMERGENCY_PHONE), constructs a POST to the Twilio Messages API using the built-in fetch function (available in Node 18+, Vercel's default runtime), and returns a JSON status. The EMERGENCY_PHONE variable accepts comma-separated numbers; the function iterates over each. The SMS body includes the UTC time of the event localized to IST using toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }), the ThingSpeak channel ID (3317905), and the web dashboard URL derived from the incoming request's Host header.

---

## V. FALL DETECTION ALGORITHM

**A. Physical Basis**

A human fall from standing height has a stereotyped two-phase acceleration signature. During the initial descent—before the body contacts a surface—gravity is the only force acting on the body and the sensor. Because the accelerometer measures specific force (the difference between kinematic acceleration and gravitational acceleration), this phase registers as near-zero total acceleration: the body and the sensor are accelerating together under gravity, so the sensor "sees" weightlessness. We measured values of 0.10g to 0.35g during controlled drops of the device from roughly 0.5 meters.

At impact, the surface arrests the body's motion in a very short time interval. The resulting deceleration can reach 2g to 8g depending on the surface hardness and fall height. The physical separation of these two phases—free-fall followed by impact, separated by 350 to 600 milliseconds for falls from 1.5 to 1.8 meters of standing height—is what distinguishes a fall from other high-g events like placing a device down firmly or bumping into furniture.

**B. State Machine Implementation**

The FSM has three states. In FALL_IDLE, the firmware reads three 16-bit signed accelerometer values from MPU6050 registers 0x3B through 0x40 on every loop iteration and computes:

    gX = AcX / 16384.0
    gY = AcY / 16384.0
    gZ = AcZ / 16384.0
    totalG = sqrt(gX² + gY² + gZ²)

The division by 16384.0 converts raw register values to g-units for the MPU6050's default ±2g full-scale range. When totalG drops below 0.40g, the FSM transitions to FREEFALL_SUSPECTED and records the current millis() timestamp.

In FREEFALL_SUSPECTED, the FSM monitors for two possible outcomes. If totalG exceeds 2.00g before 500 milliseconds have elapsed since free-fall onset, the transition to FALL_CONFIRMED fires. If the 500 ms window expires without an impact, the FSM returns to FALL_IDLE. This timeout handles situations where the sensor dipped below threshold due to a slow forward lean, an electrical glitch, or similar non-fall cause.

Upon entering FALL_CONFIRMED, the firmware sets fallFlagForCloud to 1, activates the buzzer via tone(BUZZER_PIN, 2000, 1500) for a 1.5-second alert at 2 kHz, illuminates the red LED, and begins displaying a "FALL DETECTED" message on the OLED. After 3,000 milliseconds plus a 1,000 ms margin (managed non-blockingly), the FSM resets to FALL_IDLE. The fallFlagForCloud value is cleared after the next successful ThingSpeak upload.

**C. How We Chose the Thresholds**

The 0.40g free-fall threshold was determined empirically. With the device at rest on a flat surface, totalG read consistently at 1.00g. Tilting the device to various angles did not change totalG meaningfully—it remains near 1.00g because gravity's magnitude is constant regardless of orientation. We then performed various activities: tapping the board, shaking it gently, and walking while holding it. None of these produced readings below 0.50g. Slow drops from 10 centimeters hit 0.25g to 0.35g, so setting the threshold at 0.40g gave a clean margin above the noise floor (we measured approximately ±0.05g RMS in idle readings) without triggering on everyday handling.

The 2.00g impact threshold was the value at which our simulated falls—sharp drops arrested just above a surface—reliably exceeded the threshold, while table impacts and mild bumps did not. We recognize that these values are calibrated to our physical test setup rather than derived from a large-sample biomechanical study. A deployment with different sensor placement, patient demographics, or floor materials would likely need recalibration.

---

## VI. DATA PRIVACY ANALYSIS

Health monitoring systems sit at an uncomfortable intersection: the data they collect is necessarily sensitive, but without it the monitoring function has no purpose. Complete avoidance of data collection is not an option. The relevant question is how narrowly collection can be scoped, how securely the collected data is handled, and what degree of user control is provided.

**Data minimization.** Each upload transmits exactly four values: heart rate as an integer, temperature as a float, humidity as a float, and a binary fall flag. No patient name, home address, GPS coordinates, device identifier, or physiological fingerprint is collected or transmitted. The ThingSpeak channel is identified only by a numeric ID (3317905). Someone who gained access to the channel data would see time-series numbers—potentially concerning if they indicated a fall pattern, but not traceable to an individual without external context.

**Access control.** Every protected page on the web dashboard wraps its initialization logic inside a Firebase onAuthStateChanged callback that redirects to the login page if no authenticated session exists. The mobile application uses the same Firebase listener to switch between authenticated and unauthenticated navigation stacks. The ThingSpeak read API key (GM0GNOAKA9LJKQXJ) appears in client code and carries read-only permission—an observer who obtained it could view the channel's sensor data but could not modify it. The write API key, which allows data injection, is embedded only in the firmware binary running on the physical device.

**Per-user data isolation.** All user-generated data in Firestore—emergency contacts and alert records—is stored under users/{uid}/contacts and users/{uid}/alerts, where uid is an opaque identifier assigned by Firebase Authentication. Firestore security rules restrict document access to the authenticated user whose uid matches the path. This is a simple but meaningful isolation guarantee: even if two caregivers share the same application build, their data is strictly separated at the database level.

**Credential management.** The Twilio account SID, authentication token, and phone numbers used for SMS notification are stored as Vercel environment variables. They are injected into the serverless function at runtime and do not exist in the source code repository, the compiled application, or any client-accessible artifact. This follows a standard practice for separating operational secrets from distributed code.

**Audit capability and deletion.** Every fall event confirmed by the FSM is logged to Firestore with serverTimestamp()—a server-generated timestamp that the client cannot manipulate. Users can review this history through the History screen and delete all records via a batch deletion operation. While this is not a full implementation of GDPR Article 17 (which involves formal erasure request procedures and data processor obligations), it provides a practically useful approximation of the right to erasure within the scope of a prototype system [6].

---

## VII. RESULTS

We evaluated the system through two sets of tests: fall detection accuracy and end-to-end alert latency.

**Fall detection accuracy.** We performed 20 fall simulations (the device held in hand, arm dropped sharply through approximately 0.5 meters, arrested just above a padded surface) and 15 non-fall impact events (placing the device firmly on a table, dropping it from 5 centimeters, bumping it against a wall). All 20 simulated falls triggered the FALL_CONFIRMED state. Of the 15 non-fall events, 14 were correctly classified as non-falls. One false positive occurred when the device was dropped vertically from about 15 centimeters onto a hard wooden desk surface—the drop produced a brief free-fall reading below 0.40g and the desk impact exceeded 2.00g, satisfying both FSM conditions. This suggests that the 500 ms window might need tightening for deployments where the device is frequently set down from a height, or that additional post-impact posture analysis could help discriminate genuine falls from coincidental two-phase impacts.

**Heart rate measurement.** When the MAX30102 was pressed firmly against a fingertip, BPM readings stabilized within 15 seconds and remained within ±3 BPM of a commercial pulse oximeter used as a reference. Intermittent or light contact produced erratic BPM swings, which is a known characteristic of reflection-mode photoplethysmography sensors. Our firmware addresses this by reporting BPM as zero whenever the IR channel drops below 50,000 ADU, rather than allowing noisy values to propagate to the dashboard and potentially trigger false clinical alerts.

**End-to-end alert latency.** The time from the physical fall event (buzzer activation, which occurs at FSM confirmation) to the mobile app displaying the alarm modal was measured across 10 trials. The median was approximately 12 seconds. The best case was 3 seconds (the fall happened just before a scheduled ThingSpeak upload, and the mobile app polled shortly afterward). The worst case was 34 seconds (the fall occurred just after an upload, requiring a full 20-second wait for the next one, followed by most of the mobile app's 15-second polling interval). This latency is clearly the system's most significant limitation for time-critical detection. However, the on-device buzzer activates within milliseconds of fall confirmation, providing an immediate local alert regardless of network timing.

**Hardware cost.** The final bill of materials: NodeMCU v3 development board (₹280), MAX30102 pulse oximeter (₹180), MPU6050 accelerometer (₹90), DHT11 temperature and humidity sensor (₹60), SSD1306 OLED display (₹200), passive buzzer (₹20), breadboard and jumper wires (₹100). Total: ₹930. All cloud services (ThingSpeak, Firebase, Vercel) operated within their free tiers throughout development and testing.

---

## VIII. CONCLUSION AND FUTURE WORK

MedTelemetry demonstrates that meaningful patient monitoring does not require expensive or proprietary hardware. The complete system—including fall detection, heart rate monitoring, environmental sensing, multi-layer emergency alerts, and per-user data isolation—was built for ₹930 in hardware and runs entirely on free cloud services.

The two-phase FSM achieved usable specificity in our testing, correctly rejecting 14 of 15 non-fall impact events. The mobile application's auto-dial mechanism provides an escalation path that does not depend on push notification infrastructure—a design choice that we consider important for situations where the caregiver's phone has spotty internet coverage.

Three areas merit improvement. First, the 12-to-34-second detection-to-alert latency should be reduced by replacing HTTP polling with MQTT or WebSocket-based delivery, which would bring alert latency down to seconds. Second, the firmware should incorporate deep sleep power management to make battery-powered portable deployment practical; in its current form the device must be continuously USB-powered. Third, the ThingSpeak write API key should ideally be stored in a protected region of the microcontroller's memory rather than in compilable source code, though the practical risk is limited given that the key carries no read permissions.

The broader takeaway is that privacy-aware design and low hardware cost are not in tension with each other. Collecting only what is medically necessary, isolating data by user identity, and keeping credentials out of client code added engineering complexity roughly proportional to their importance—which in our experience was not much.

---

## REFERENCES

[1] A. F. Ambrose, G. Paul, and J. M. Hausdorff, "Risk factors for falls among older adults: A review of the literature," Maturitas, vol. 75, no. 1, pp. 51–61, May 2013. doi: 10.1016/j.maturitas.2013.02.009

[2] A. K. Bourke, J. V. O'Brien, and G. M. Lyons, "Evaluation of a threshold-based tri-axial accelerometer fall detection algorithm," Gait & Posture, vol. 26, no. 2, pp. 194–199, Aug. 2007. doi: 10.1016/j.gaitpost.2006.09.012

[3] M. Kangas, A. Konttila, P. Lindgren, I. Winblad, and T. Jämsä, "Comparison of low-complexity fall detection algorithms for body attached accelerometers," Gait & Posture, vol. 28, no. 2, pp. 285–291, Aug. 2008. doi: 10.1016/j.gaitpost.2008.01.003

[4] R. Igual, C. Medrano, and I. Plaza, "Challenges, issues and trends in fall detection systems," BioMedical Engineering OnLine, vol. 12, no. 66, Jul. 2013. doi: 10.1186/1475-925X-12-66

[5] A. Ukil, S. Bandyopadhyay, C. Puri, and A. Pal, "IoT healthcare analytics: The importance of anomaly detection," in Proc. IEEE 30th Int. Conf. Advanced Information Networking and Applications (AINA), Crans-Montana, Switzerland, 2016, pp. 994–997. doi: 10.1109/AINA.2016.158

[6] European Parliament and Council of the European Union, "Regulation (EU) 2016/679 — General Data Protection Regulation," Official Journal of the European Union, vol. L 119, pp. 1–88, May 2016.

[7] Espressif Systems, "ESP8266 Technical Reference," Version 1.7, Shanghai, China, 2020. [Online]. Available: https://www.espressif.com/sites/default/files/documentation/esp8266-technical_reference_en.pdf

[8] Maxim Integrated, "MAX30102 High-Sensitivity Pulse Oximeter and Heart-Rate Sensor for Wearable Health," Datasheet, Rev. 3, San Jose, CA, 2020.
