# MedTelemetry — IoT Geriatric Health Monitor

A low-cost IoT health-monitoring platform for older adults, combining embedded sensors, cloud telemetry, web and mobile dashboards, and multi-layer fall alerts.

> **Project type:** Team-based embedded systems and IoT project  
> **Core stack:** ESP8266, Arduino/C++, Firebase, JavaScript, React Native, ThingSpeak, Vercel, Twilio  
> **Focus areas:** Sensor integration, fall detection, real-time telemetry, emergency response, and privacy-aware design

## Problem Statement

Older adults living independently may need continuous but non-intrusive monitoring for falls and abnormal vital signs. MedTelemetry explores an affordable system that collects a limited set of health and motion readings, detects possible falls, and escalates alerts through local, web, mobile, call, and SMS channels.

## System Architecture

| Component | Technology | Purpose |
|---|---|---|
| Sensor node | ESP8266, MAX30102, MPU6050, DHT11, SSD1306 | Vital-sign sensing, motion analysis, and local feedback |
| Cloud telemetry | ThingSpeak | Time-series sensor storage and visualization |
| Authentication and application data | Firebase Auth and Firestore | User management, contacts, and event history |
| Web dashboard | HTML, CSS, JavaScript, Chart.js | Real-time monitoring and fall alerts |
| Mobile application | React Native with Expo | Mobile monitoring and emergency auto-dial workflow |
| SMS service | Vercel Serverless and Twilio | Server-side emergency text notifications |

```mermaid
flowchart LR
    Sensors[MAX30102 + MPU6050 + DHT11] --> ESP[ESP8266 Sensor Node]
    ESP --> Local[OLED + Buzzer]
    ESP --> Telemetry[ThingSpeak Telemetry]
    ESP --> Firebase[Firebase / Firestore]
    Firebase --> Web[Web Dashboard]
    Firebase --> Mobile[React Native App]
    Mobile --> Dial[Emergency Auto-Dial]
    Firebase --> Webhook[Vercel Alert Webhook]
    Webhook --> SMS[Twilio SMS]
```

## Key Features

- **Two-phase fall detection:** a finite-state workflow checks for free fall below `0.40g`, followed by impact above `2.00g` within `500 ms`
- **Heart-rate monitoring:** MAX30102 readings use a four-sample rolling average with no-finger detection
- **Layered emergency response:** buzzer → OLED warning → web alarm → mobile alarm and auto-dial → SMS
- **Thirty-second auto-dial countdown:** gives the user time to cancel a false alarm before the mobile app initiates a call
- **Real-time dashboards:** web and mobile interfaces expose vitals and recorded fall events
- **Per-user data isolation:** Firebase-backed authentication separates application data by user
- **Privacy-aware telemetry:** the prototype limits collection to four numeric sensor values rather than audio, video, or continuous location data

## Hardware Prototype

Approximate prototype cost: **₹930**

| Component | Approximate cost |
|---|---:|
| NodeMCU v3 / ESP8266 | ₹280 |
| MAX30102 pulse oximeter | ₹180 |
| MPU6050 accelerometer and gyroscope | ₹90 |
| DHT11 temperature and humidity sensor | ₹60 |
| SSD1306 OLED display | ₹200 |
| Passive buzzer | ₹20 |
| Breadboard and jumper wires | ₹100 |

## Repository Structure

```text
MedTelemetry-IoT/
├── patient_monitor_v2/         # ESP8266 firmware
│   └── patient_monitor_v2.ino
├── web_dashboard/              # Web dashboard and serverless alert endpoint
│   ├── index.html
│   ├── dashboard.html
│   ├── contacts.html
│   ├── history.html
│   ├── css/styles.css
│   ├── js/
│   │   ├── firebase-config.js
│   │   └── auth.js
│   └── api/fall-alert.js
├── mobile_app/                 # React Native / Expo application
│   ├── App.js
│   ├── screens/
│   │   ├── LoginScreen.js
│   │   ├── DashboardScreen.js
│   │   ├── ContactsScreen.js
│   │   └── HistoryScreen.js
│   └── services/firebase.js
└── medtelemetry_ieee.tex       # IEEE-format technical paper
```

## Configuration Notes

The firmware, dashboard, mobile app, Firebase project, ThingSpeak channel, and Twilio integration require environment-specific configuration before deployment. Do not commit real API keys, service credentials, phone numbers, or Firebase administrative secrets to the repository.

## Engineering Considerations

- Sensor thresholds may require calibration for different users and device placements.
- Consumer-grade sensors are not substitutes for certified medical devices.
- Emergency actions should include false-positive handling and explicit user consent.
- Production deployment would require stronger reliability testing, secure secret management, monitoring, and regulatory review.

## Team

- **Sanjith S** — 23BCE0695
- **Sohan Manna** — 23BCT0002
- **Akshat Sparsh** — 23BDS0149
- **Anuprakash Dubey** — 23BDS0162

School of Computer Science and Engineering, VIT Vellore

## Disclaimer

MedTelemetry is an academic prototype and is not a medical device. It must not be relied upon for diagnosis, treatment, or guaranteed emergency response.
