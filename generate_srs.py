from docx import Document
from docx.shared import Pt, RGBColor, Inches, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import datetime

doc = Document()

# ── Page margins ──
for section in doc.sections:
    section.top_margin    = Cm(2.5)
    section.bottom_margin = Cm(2.5)
    section.left_margin   = Cm(2.5)
    section.right_margin  = Cm(2.5)

def h(doc, text, level=1, color=None):
    p = doc.add_heading(text, level=level)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    for run in p.runs:
        if color:
            run.font.color.rgb = RGBColor(*color)
    return p

def body(doc, text, bold=False, size=11):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = bold
    run.font.size = Pt(size)
    return p

def bullet(doc, text, level=0):
    p = doc.add_paragraph(text, style='List Bullet')
    p.paragraph_format.left_indent = Inches(0.25 * (level + 1))
    return p

def numbered(doc, text):
    return doc.add_paragraph(text, style='List Number')

def hr(doc):
    p = doc.add_paragraph()
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), '6')
    bottom.set(qn('w:space'), '1')
    bottom.set(qn('w:color'), 'AAAAAA')
    pBdr.append(bottom)
    pPr.append(pBdr)
    return p

# ═══════════════════════════════════════════════════════════════
#  COVER PAGE
# ═══════════════════════════════════════════════════════════════
doc.add_paragraph()
doc.add_paragraph()

title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = title.add_run("SOFTWARE REQUIREMENTS SPECIFICATION")
run.bold = True
run.font.size = Pt(18)
run.font.color.rgb = RGBColor(0x1A, 0x23, 0x7E)

sub = doc.add_paragraph()
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
run2 = sub.add_run("IEEE Std 830-1998 Compliant")
run2.font.size = Pt(12)
run2.font.color.rgb = RGBColor(0x55, 0x55, 0x55)

doc.add_paragraph()

proj = doc.add_paragraph()
proj.alignment = WD_ALIGN_PARAGRAPH.CENTER
run3 = proj.add_run("MedTelemetry: IoT-Based Smart Geriatric Patient\nTelemetry and Fall Detection System")
run3.bold = True
run3.font.size = Pt(15)

doc.add_paragraph()
doc.add_paragraph()

# Team table
team_table = doc.add_table(rows=5, cols=2)
team_table.alignment = WD_TABLE_ALIGNMENT.CENTER
team_table.style = 'Table Grid'
headers = ["Name", "Registration Number"]
for c, h_text in enumerate(headers):
    cell = team_table.rows[0].cells[c]
    cell.text = h_text
    cell.paragraphs[0].runs[0].bold = True
    cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

members = [
    ("Sanjith S",         "23BCE0695"),
    ("Sohan Manna",       "23BCT0002"),
    ("Akshat Sparsh",     "23BDS0149"),
    ("Anuprakash Dubey",  "23BDS0162"),
]
for i, (name, reg) in enumerate(members, start=1):
    row = team_table.rows[i]
    row.cells[0].text = name
    row.cells[1].text = reg
    row.cells[1].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

doc.add_paragraph()

meta_table = doc.add_table(rows=4, cols=2)
meta_table.alignment = WD_TABLE_ALIGNMENT.CENTER
meta_table.style = 'Table Grid'
meta_data = [
    ("Course",      "Data Privacy and Protection — CSE3009"),
    ("Institution", "Vellore Institute of Technology (VIT)"),
    ("Version",     "1.0"),
    ("Date",        datetime.date.today().strftime("%B %d, %Y")),
]
for i, (label, value) in enumerate(meta_data):
    meta_table.rows[i].cells[0].text = label
    meta_table.rows[i].cells[0].paragraphs[0].runs[0].bold = True
    meta_table.rows[i].cells[1].text = value

doc.add_page_break()

# ═══════════════════════════════════════════════════════════════
#  TABLE OF CONTENTS
# ═══════════════════════════════════════════════════════════════
h(doc, "Table of Contents", level=1)
toc_items = [
    "1. Introduction",
    "   1.1 Purpose",
    "   1.2 Scope",
    "   1.3 Definitions, Acronyms, and Abbreviations",
    "   1.4 References",
    "   1.5 Overview",
    "2. Overall Description",
    "   2.1 Product Perspective",
    "   2.2 Product Functions",
    "   2.3 User Characteristics",
    "   2.4 Constraints",
    "   2.5 Assumptions and Dependencies",
    "3. Specific Requirements",
    "   3.1 External Interface Requirements",
    "   3.2 Functional Requirements",
    "   3.3 Performance Requirements",
    "   3.4 Design Constraints",
    "   3.5 Software System Attributes",
    "   3.6 Non-Functional Requirements",
    "4. Data Privacy & Security Analysis",
    "5. Appendix",
]
for item in toc_items:
    p = doc.add_paragraph(item)
    p.paragraph_format.left_indent = Inches(0.25 if item.startswith("   ") else 0)
    p.runs[0].font.size = Pt(11)

doc.add_page_break()

# ═══════════════════════════════════════════════════════════════
#  SECTION 1: INTRODUCTION
# ═══════════════════════════════════════════════════════════════
h(doc, "1. Introduction", level=1)

h(doc, "1.1 Purpose", level=2)
body(doc, (
    "This Software Requirements Specification (SRS) document describes the functional and non-functional "
    "requirements for the MedTelemetry system — an IoT-based smart patient telemetry and fall detection platform "
    "designed for geriatric care. This document is prepared in accordance with IEEE Std 830-1998 and serves as the "
    "primary reference for design, development, and verification of the system. It is intended for the development "
    "team, project evaluators, and faculty reviewers."
))

h(doc, "1.2 Scope", level=2)
body(doc, (
    "MedTelemetry is a low-cost, multi-layered patient monitoring system consisting of three tightly integrated "
    "subsystems:"
))
bullet(doc, "Embedded Firmware: An ESP8266 microcontroller-based wearable device that continuously reads "
       "biometric and environmental data from attached sensors, performs on-device clinical evaluation, and "
       "transmits data to a cloud IoT platform every 20 seconds.")
bullet(doc, "Web Dashboard: A browser-based monitoring interface that authenticates caregivers, retrieves "
       "live sensor data, and displays real-time vital charts, fall alerts, and emergency contact management.")
bullet(doc, "Mobile Application: A standalone Android application (APK) that mirrors the web dashboard "
       "functionality and adds a critical life-safety feature — a 30-second auto-call countdown that "
       "automatically dials a registered emergency contact upon fall detection.")
body(doc, (
    "The system is designed to address the gap in affordable, always-on patient monitoring for elderly "
    "individuals living at home or in care facilities with limited supervision. It demonstrates end-to-end "
    "data privacy principles including authentication, data minimization, access control, and secure "
    "credential management."
))

h(doc, "1.3 Definitions, Acronyms, and Abbreviations", level=2)
def_table = doc.add_table(rows=15, cols=2)
def_table.style = 'Table Grid'
defs = [
    ("Term / Acronym", "Definition"),
    ("ESP8266",        "A low-cost WiFi-enabled microcontroller used as the system's embedded processor"),
    ("MAX30102",       "Pulse oximetry and heart rate sensor from Maxim Integrated"),
    ("MPU6050",        "6-axis accelerometer and gyroscope from InvenSense, used for fall detection"),
    ("DHT11",          "Digital temperature and humidity sensor"),
    ("SSD1306",        "0.96\" OLED display module driven over I2C"),
    ("BPM",            "Beats Per Minute — unit of heart rate measurement"),
    ("FSM",            "Finite State Machine — deterministic logic model for fall detection"),
    ("ThingSpeak",     "MathWorks IoT cloud platform for sensor data storage and API access"),
    ("Firebase",       "Google's cloud platform used for authentication (Auth) and NoSQL database (Firestore)"),
    ("Firestore",      "Google Cloud Firestore — document-oriented NoSQL database"),
    ("Vercel",         "Serverless cloud hosting platform for the web dashboard and webhook API"),
    ("Twilio",         "Cloud communications platform used for sending SMS emergency notifications"),
    ("SRS",            "Software Requirements Specification"),
    ("APK",            "Android Package Kit — the installable Android application binary"),
]
for i, (term, defn) in enumerate(defs):
    def_table.rows[i].cells[0].text = term
    def_table.rows[i].cells[1].text = defn
    if i == 0:
        for cell in def_table.rows[i].cells:
            cell.paragraphs[0].runs[0].bold = True

h(doc, "1.4 References", level=2)
bullet(doc, "IEEE Std 830-1998 — IEEE Recommended Practice for Software Requirements Specifications")
bullet(doc, "ESP8266 Technical Reference — Espressif Systems, 2023")
bullet(doc, "ThingSpeak API Documentation — MathWorks, https://www.mathworks.com/help/thingspeak/")
bullet(doc, "Firebase Documentation — Google, https://firebase.google.com/docs")
bullet(doc, "React Native Documentation — Meta, https://reactnative.dev/docs")
bullet(doc, "Expo SDK 54 Documentation — https://docs.expo.dev/")
bullet(doc, "MAX30102 Datasheet — Maxim Integrated, 2020")
bullet(doc, "MPU-6050 Product Specification — InvenSense, Rev 3.4")
bullet(doc, "GDPR Article 5 — Principles relating to processing of personal data")

h(doc, "1.5 Overview", level=2)
body(doc, (
    "Section 2 provides an overall description of the MedTelemetry system including its context, "
    "functions, user profiles, and constraints. Section 3 specifies detailed functional and non-functional "
    "requirements organized by component. Section 4 provides a dedicated data privacy and security analysis. "
    "Section 5 contains appendices including the system architecture diagram and data flow description."
))

doc.add_page_break()

# ═══════════════════════════════════════════════════════════════
#  SECTION 2: OVERALL DESCRIPTION
# ═══════════════════════════════════════════════════════════════
h(doc, "2. Overall Description", level=1)

h(doc, "2.1 Product Perspective", level=2)
body(doc, (
    "MedTelemetry is a self-contained patient monitoring ecosystem that interfaces with external cloud "
    "services. It is not a module of a larger system but a complete, independently deployable solution. "
    "The system is composed of three primary subsystems communicating via standard internet protocols:"
))
body(doc, "System Context:", bold=True)
bullet(doc, "The Embedded Device (ESP8266) communicates with ThingSpeak via HTTP GET requests over WiFi.")
bullet(doc, "The Web Dashboard and Mobile App communicate with ThingSpeak via REST API to retrieve sensor data, "
       "and with Firebase via its SDKs for authentication and user data.")
bullet(doc, "The Vercel serverless function receives webhooks from ThingSpeak when a fall is detected and triggers "
       "SMS notifications via the Twilio REST API.")
body(doc, (
    "All communication channels use HTTPS encryption. No direct peer-to-peer communication exists between "
    "the device and the client applications — all data flows through the cloud intermediaries."
))

h(doc, "2.2 Product Functions", level=2)
body(doc, "The system provides the following primary functions:", bold=True)
numbered(doc, "Continuous Biometric Monitoring: Measures heart rate (BPM) via infrared photoplethysmography, "
         "ambient temperature (°C) and relative humidity (%) via DHT11 sensor.")
numbered(doc, "Two-Phase Fall Detection: Detects patient falls using a Finite State Machine that requires "
         "sequential detection of free-fall (acceleration < 0.40g) followed by impact (acceleration > 2.00g) "
         "within a 500ms window to minimize false positives.")
numbered(doc, "On-Device Clinical Evaluation: Continuously evaluates sensor readings against clinical thresholds "
         "(Bradycardia <50 BPM, Tachycardia >120 BPM, Hypothermia <35°C, Heatstroke risk ≥38°C with high humidity) "
         "and displays appropriate alerts on the OLED screen.")
numbered(doc, "Real-Time Cloud Telemetry: Uploads sensor data to ThingSpeak IoT cloud every 20 seconds, "
         "with WiFi watchdog that automatically reconnects on network loss.")
numbered(doc, "Authenticated Web Dashboard: Provides a glassmorphism-styled browser-based interface with "
         "live vital cards, Chart.js historical trend charts, and visual alert system accessible only to "
         "authenticated users.")
numbered(doc, "Mobile Emergency Response: Provides a standalone Android application that triggers a full-screen "
         "alarm with 30-second countdown and auto-dials the primary emergency contact when a fall is detected.")
numbered(doc, "Emergency Contact Management: Allows authenticated users to add, edit, and delete emergency "
         "contacts stored per-user in Firebase Firestore, with designation of a primary contact for auto-dialing.")
numbered(doc, "Alert History Logging: Persistently logs all detected fall events to Firestore with timestamps "
         "for medical review and pattern analysis.")
numbered(doc, "SMS Notification: Sends automated SMS alerts via Twilio API when ThingSpeak detects a fall "
         "event, functioning independently of whether any app is running.")

h(doc, "2.3 User Characteristics", level=2)
body(doc, "The system has three distinct user personas:")
body(doc, "1. Elderly Patient (Device User)", bold=True)
body(doc, "Wears or keeps the device nearby. Has no direct software interaction. "
     "Benefits passively from monitoring and local alarms. No technical skill required.")
body(doc, "2. Family Caregiver (Mobile App User)", bold=True)
body(doc, "Uses the Android app installed on their personal phone. Receives fall alerts, "
     "manages emergency contacts, reviews alert history. Requires basic smartphone proficiency. "
     "This is the primary beneficiary of the emergency auto-call feature.")
body(doc, "3. Doctor / Care Administrator (Web Dashboard User)", bold=True)
body(doc, "Accesses the web dashboard on a PC or laptop for clinical review of vital trends. "
     "Reviews historical charts and alert logs. Requires basic web browsing skills.")

h(doc, "2.4 Constraints", level=2)
bullet(doc, "Hardware Constraint: ESP8266 only supports 2.4 GHz WiFi networks — not compatible with 5 GHz-only networks.")
bullet(doc, "Power Constraint: The device requires a stable 3.3V–5V power supply; battery life management is not implemented in this version.")
bullet(doc, "Connectivity Constraint: Real-time monitoring requires active internet connectivity on both the device and the client application side. Local LAN fallback is not supported.")
bullet(doc, "ThingSpeak Rate Limit: Free tier is limited to one update per 15 seconds; firmware enforces a 20-second upload interval.")
bullet(doc, "Mobile Platform: The application is built for Android only in this version. iOS support requires additional Expo/EAS configuration.")
bullet(doc, "Auto-Call Mechanism: The auto-call feature uses the device's native telephony via `tel:` URI linking. It requires the user's phone to have a valid SIM card with calling capabilities.")
bullet(doc, "Firebase Free Tier: Firestore is limited to 50,000 reads and 20,000 writes per day on the free Spark plan.")

h(doc, "2.5 Assumptions and Dependencies", level=2)
bullet(doc, "Assumption: The patient's home has a stable 2.4 GHz WiFi network with internet access.")
bullet(doc, "Assumption: The caregiver's Android phone remains charged and the MedTelemetry app is not force-stopped by battery optimization.")
bullet(doc, "Assumption: Emergency contacts have valid phone numbers capable of receiving calls and SMS.")
bullet(doc, "Dependency: ThingSpeak API availability (uptime SLA: 99.5% per MathWorks).")
bullet(doc, "Dependency: Firebase Auth and Firestore service availability (Google SLA: 99.95%).")
bullet(doc, "Dependency: Vercel serverless function availability for SMS webhook relay.")
bullet(doc, "Dependency: Twilio account with active SMS-capable phone number and sufficient credits.")

doc.add_page_break()

# ═══════════════════════════════════════════════════════════════
#  SECTION 3: SPECIFIC REQUIREMENTS
# ═══════════════════════════════════════════════════════════════
h(doc, "3. Specific Requirements", level=1)

h(doc, "3.1 External Interface Requirements", level=2)

h(doc, "3.1.1 Hardware Interfaces", level=3)
hw_table = doc.add_table(rows=7, cols=4)
hw_table.style = 'Table Grid'
hw_headers = ["Component", "Model", "Interface", "Purpose"]
for c, hdr in enumerate(hw_headers):
    hw_table.rows[0].cells[c].text = hdr
    hw_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
hw_data = [
    ("Microcontroller", "ESP8266 NodeMCU v3", "USB (flashing), GPIO, I2C, PWM", "System processor + WiFi"),
    ("Heart Rate Sensor", "MAX30102", "I2C (SDA=D2, SCL=D1)", "BPM measurement via IR"),
    ("Accel/Gyro", "MPU6050", "I2C (shared bus)", "Fall detection (3-axis)"),
    ("Temp/Humidity", "DHT11", "Single-wire digital (D4)", "Ambient environment"),
    ("Display", "SSD1306 OLED 128×64", "I2C (shared bus, 0x3C)", "Local vital display"),
    ("Alert", "Passive Buzzer", "GPIO PWM (D5)", "Fall audio alarm"),
]
for i, row_data in enumerate(hw_data, start=1):
    for c, val in enumerate(row_data):
        hw_table.rows[i].cells[c].text = val

h(doc, "3.1.2 Software Interfaces", level=3)
sw_table = doc.add_table(rows=6, cols=3)
sw_table.style = 'Table Grid'
sw_headers = ["Service", "Interface Type", "Data Exchanged"]
for c, hdr in enumerate(sw_headers):
    sw_table.rows[0].cells[c].text = hdr
    sw_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
sw_data = [
    ("ThingSpeak", "REST API (HTTP GET)", "field1=temp, field2=hum, field3=fall, field4=bpm"),
    ("Firebase Auth", "Firebase JS/RN SDK", "Email, password, UID, display name, session tokens"),
    ("Cloud Firestore", "Firebase SDK", "User contacts JSON, alert documents with timestamps"),
    ("Twilio", "REST API (HTTPS POST)", "To/From phone, message body, account credentials"),
    ("Vercel", "HTTP POST webhook", "ThingSpeak React payload with fall event data"),
]
for i, row_data in enumerate(sw_data, start=1):
    for c, val in enumerate(row_data):
        sw_table.rows[i].cells[c].text = val

h(doc, "3.1.3 Communication Interfaces", level=3)
bullet(doc, "Device → ThingSpeak: HTTP GET over WiFi (port 80), interval 20 seconds")
bullet(doc, "Web/Mobile → ThingSpeak: HTTPS GET (port 443), polling interval 15 seconds")
bullet(doc, "Web/Mobile → Firebase: HTTPS WebSocket-based SDK, persistent connection")
bullet(doc, "ThingSpeak → Vercel: HTTPS POST webhook triggered by React condition (field3 > 0)")
bullet(doc, "Vercel → Twilio: HTTPS POST with URL-encoded form body")

h(doc, "3.2 Functional Requirements", level=2)

h(doc, "3.2.1 Firmware Requirements (FR-FW)", level=3)
fr_fw = [
    ("FR-FW-01", "The firmware shall initialize I2C communication on pins SDA=D2, SCL=D1 and establish communication with MAX30102, MPU6050, and SSD1306 devices within 5 seconds of power-on."),
    ("FR-FW-02", "The firmware shall read heart rate data from MAX30102 continuously in the main loop using interrupt-driven beat detection (checkForBeat()) with a rolling 4-sample average."),
    ("FR-FW-03", "The firmware shall read accelerometer data from MPU6050 and compute total gravitational magnitude as sqrt(gX² + gY² + gZ²) each loop iteration."),
    ("FR-FW-04", "The firmware shall implement a two-phase fall detection FSM with states: FALL_IDLE → FREEFALL_SUSPECTED → FALL_CONFIRMED. Free-fall threshold: <0.40g. Impact threshold: >2.00g. Detection window: 500ms."),
    ("FR-FW-05", "Upon fall confirmation, the firmware shall: (a) activate buzzer at 2kHz for 1.5 seconds, (b) set fallFlagForCloud=1, (c) display 'FALL DETECTED' on OLED for 3 seconds without blocking the main loop."),
    ("FR-FW-06", "The firmware shall read temperature and humidity from DHT11 every 2 seconds and evaluate against clinical thresholds: Bradycardia <50 BPM, Tachycardia >120 BPM, Hypothermia <35°C, Heatstroke ≥38°C."),
    ("FR-FW-07", "The firmware shall upload sensor data to ThingSpeak every 20 seconds via HTTP GET to api.thingspeak.com/update with the write API key."),
    ("FR-FW-08", "The firmware shall implement a WiFi watchdog that checks connection status during each upload cycle and automatically reconnects with a 10-second timeout if disconnected."),
    ("FR-FW-09", "The OLED display shall update every 500ms and show: temperature, humidity, WiFi signal strength (RSSI bars), heart rate (BPM), clinical status, and seconds since last cloud sync."),
]
for req_id, req_text in fr_fw:
    p = doc.add_paragraph()
    p.add_run(f"{req_id}: ").bold = True
    p.add_run(req_text)

h(doc, "3.2.2 Web Dashboard Requirements (FR-WD)", level=3)
fr_wd = [
    ("FR-WD-01", "The web dashboard shall redirect unauthenticated users from dashboard.html, contacts.html, and history.html to index.html (login page)."),
    ("FR-WD-02", "The login page shall support email/password authentication and Google Sign-In via Firebase Auth. It shall display user-friendly error messages mapped from Firebase error codes."),
    ("FR-WD-03", "The dashboard shall poll ThingSpeak via HTTPS GET every 15 seconds and update all vital cards without requiring a page refresh."),
    ("FR-WD-04", "The dashboard shall display four vital cards: Heart Rate (BPM), Temperature (°C), Humidity (%), and Fall Status, each with color-coded status indicators (green/yellow/red)."),
    ("FR-WD-05", "The dashboard shall render Chart.js line charts for the last 30 readings of BPM and Temperature with timestamps on the x-axis."),
    ("FR-WD-06", "When field3=1 (fall detected), the dashboard shall: (a) flash the screen red, (b) play an audio alarm via Web Audio API, (c) update the status pill to 'FALL DETECTED', (d) log the event to Firestore."),
    ("FR-WD-07", "The contacts page shall load emergency contacts from Firestore (users/{uid}/contacts) and render them as cards with edit and delete functionality."),
    ("FR-WD-08", "The history page shall load the last 100 alerts from Firestore ordered by timestamp descending, display total/fall/HR/temp statistics, and support filtering by alert type."),
]
for req_id, req_text in fr_wd:
    p = doc.add_paragraph()
    p.add_run(f"{req_id}: ").bold = True
    p.add_run(req_text)

h(doc, "3.2.3 Mobile Application Requirements (FR-MA)", level=3)
fr_ma = [
    ("FR-MA-01", "The app shall persist authentication sessions using AsyncStorage so users remain logged in after closing and reopening the app."),
    ("FR-MA-02", "The app shall poll ThingSpeak every 15 seconds using setInterval and update all vital cards in the Dashboard screen."),
    ("FR-MA-03", "Upon detecting field3=1 (fall), the app shall: (a) display a full-screen red Modal, (b) play a looping alarm sound via expo-av with playsInSilentModeIOS=true, (c) activate continuous vibration pattern [0, 800, 400, 800], (d) animate a pulsing 🚨 icon, (e) start a 30-second countdown."),
    ("FR-MA-04", "If the 30-second countdown expires without user interaction, the app shall automatically open the native phone dialer with the primary emergency contact's number pre-filled using Linking.openURL('tel:{number}')."),
    ("FR-MA-05", "The app shall use a contactRef (React ref) to always hold the latest primary contact data, preventing stale closure bugs in the auto-call mechanism."),
    ("FR-MA-06", "The user shall be able to dismiss the fall alarm by tapping 'I'M OKAY' which stops the sound, cancels vibration, and hides the modal without initiating a call."),
    ("FR-MA-07", "The Contacts screen shall support full CRUD operations on Firestore, with a relationship chip selector, primary contact toggle, and Call/SMS quick-action buttons using tel: and sms: URI schemes."),
    ("FR-MA-08", "The History screen shall display alert statistics (total, falls, HR anomalies, temperature), support pull-to-refresh, and allow clearing all history with confirmation."),
]
for req_id, req_text in fr_ma:
    p = doc.add_paragraph()
    p.add_run(f"{req_id}: ").bold = True
    p.add_run(req_text)

h(doc, "3.2.4 Notification Requirements (FR-NT)", level=3)
fr_nt = [
    ("FR-NT-01", "The Vercel serverless function at /api/fall-alert shall accept POST requests from ThingSpeak React webhooks."),
    ("FR-NT-02", "The function shall read Twilio credentials exclusively from Vercel environment variables (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, EMERGENCY_PHONE)."),
    ("FR-NT-03", "The function shall send an SMS via Twilio REST API containing: alert type, timestamp (IST timezone), channel ID, and dashboard URL."),
    ("FR-NT-04", "The function shall support comma-separated EMERGENCY_PHONE values to notify multiple recipients simultaneously."),
]
for req_id, req_text in fr_nt:
    p = doc.add_paragraph()
    p.add_run(f"{req_id}: ").bold = True
    p.add_run(req_text)

h(doc, "3.3 Performance Requirements", level=2)
perf_table = doc.add_table(rows=7, cols=3)
perf_table.style = 'Table Grid'
perf_headers = ["Requirement", "Metric", "Target"]
for c, hdr in enumerate(perf_headers):
    perf_table.rows[0].cells[c].text = hdr
    perf_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
perf_data = [
    ("Data Upload Frequency", "Device → ThingSpeak", "Every 20 seconds"),
    ("Dashboard Refresh Rate", "Web/Mobile → ThingSpeak", "Every 15 seconds"),
    ("Fall Detection Latency", "Impact to OLED alert", "< 500ms"),
    ("Fall Alarm Trigger (Mobile)", "field3=1 to modal shown", "< 2 seconds"),
    ("Auto-Call Countdown", "Time before dialing", "30 seconds"),
    ("WiFi Reconnect Timeout", "Watchdog reconnect attempt", "10 seconds max"),
]
for i, row_data in enumerate(perf_data, start=1):
    for c, val in enumerate(row_data):
        perf_table.rows[i].cells[c].text = val

h(doc, "3.4 Design Constraints", level=2)
bullet(doc, "The firmware must be implemented in Arduino C++ to maintain compatibility with the ESP8266 Arduino core and available sensor libraries.")
bullet(doc, "The web dashboard must use only CDN-hosted JavaScript libraries (no build step) to remain deployable as a static site on Vercel.")
bullet(doc, "The mobile application must be built using React Native with Expo SDK 54 to enable cloud APK generation without requiring Android Studio.")
bullet(doc, "ThingSpeak write interval must not be less than 15 seconds to comply with free tier rate limits.")
bullet(doc, "All API keys and secrets must not be hardcoded in client-side code; Vercel environment variables must be used for sensitive credentials.")

h(doc, "3.5 Software System Attributes", level=2)

h(doc, "3.5.1 Reliability", level=3)
bullet(doc, "The WiFi watchdog ensures the device automatically recovers from network disconnections without requiring physical intervention.")
bullet(doc, "The mobile app uses polling (not WebSocket) to ensure compatibility across Android versions and network conditions.")
bullet(doc, "The two-phase FSM eliminates single-point false positives by requiring two sequential events for fall confirmation.")

h(doc, "3.5.2 Availability", level=3)
bullet(doc, "The system leverages cloud platforms with high SLAs: Firebase (99.95%), ThingSpeak (99.5%), Vercel (99.99%).")
bullet(doc, "The on-device buzzer and OLED continue to function as a local alarm even during internet outages.")

h(doc, "3.5.3 Security", level=3)
bullet(doc, "All HTTP communications use HTTPS/TLS encryption.")
bullet(doc, "Firebase Authentication enforces user identity verification before any Firestore data access.")
bullet(doc, "Firestore security rules restrict data access to authenticated document owners (users/{uid}/*).")
bullet(doc, "ThingSpeak write API key is embedded only in device firmware; read API key is used in client applications.")
bullet(doc, "Twilio credentials are stored exclusively in Vercel environment variables, never in source code or client-side files.")

h(doc, "3.5.4 Maintainability", level=3)
bullet(doc, "Clinical thresholds (BPM, temperature, humidity) are defined as named constants in both firmware and client configuration files for easy modification.")
bullet(doc, "The ThingSpeak channel ID and API keys are centralized in a single firebase-config.js and services/firebase.js for the web and mobile applications respectively.")

h(doc, "3.6 Non-Functional Requirements", level=2)
nfr_table = doc.add_table(rows=7, cols=3)
nfr_table.style = 'Table Grid'
nfr_headers = ["ID", "Category", "Requirement"]
for c, hdr in enumerate(nfr_headers):
    nfr_table.rows[0].cells[c].text = hdr
    nfr_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
nfr_data = [
    ("NFR-01", "Usability",     "The mobile alarm modal must be operable with a single thumb in any lighting condition. Text size minimum 15pt."),
    ("NFR-02", "Portability",   "The web dashboard must render correctly on Chrome, Edge, and Firefox (desktop). Mobile app targets Android 8.0+."),
    ("NFR-03", "Scalability",   "The cloud backend supports horizontal scaling via Firebase and ThingSpeak. Multi-patient support can be added by mapping device IDs to user profiles."),
    ("NFR-04", "Compliance",    "The system follows GDPR data minimization — only BPM, temperature, humidity, and fall status are collected. No video, audio, or biometric identity data."),
    ("NFR-05", "Cost",          "Hardware cost under ₹1,500. All cloud services operate on free tiers for development/prototype use."),
    ("NFR-06", "Accessibility", "Fall alarm uses both visual (full-screen red) and audio/haptic (alarm + vibration) modalities to be effective for hard-of-hearing caregivers."),
]
for i, row_data in enumerate(nfr_data, start=1):
    for c, val in enumerate(row_data):
        nfr_table.rows[i].cells[c].text = val

doc.add_page_break()

# ═══════════════════════════════════════════════════════════════
#  SECTION 4: DATA PRIVACY & SECURITY ANALYSIS
# ═══════════════════════════════════════════════════════════════
h(doc, "4. Data Privacy and Security Analysis", level=1)
body(doc, (
    "This section documents the system's compliance with data privacy principles, which is a core academic "
    "objective of this project (CSE3009 — Data Privacy and Protection)."
))

privacy_table = doc.add_table(rows=8, cols=3)
privacy_table.style = 'Table Grid'
priv_headers = ["Privacy Principle", "Implementation", "Location in Code"]
for c, hdr in enumerate(priv_headers):
    privacy_table.rows[0].cells[c].text = hdr
    privacy_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
priv_data = [
    ("Data Minimization",       "Only 4 data fields collected: BPM, temperature, humidity, fall flag (0/1). No PII collected on device.", "firmware: ThingSpeak URL construction"),
    ("Access Control",          "Firebase Authentication gates all web pages and mobile screens. Unauthenticated requests redirect to login.", "web: js/auth.js requireAuth(); mobile: App.js onAuthStateChanged"),
    ("Data Isolation",          "Each user's contacts and alerts stored under users/{uid}/— separate namespace per account.", "Firestore path: users/{uid}/contacts, users/{uid}/alerts"),
    ("Encryption in Transit",   "All API calls use HTTPS/TLS 1.2+. ThingSpeak, Firebase, Twilio, and Vercel all enforce HTTPS.", "All fetch() calls; Firebase SDK default"),
    ("Secret Management",       "ThingSpeak write key embedded only in firmware binary. Twilio secrets stored in Vercel env vars, never in source.", "eas.json, vercel.json, environment variables"),
    ("Audit Trail",             "Every fall event and clinical alert is logged with server-side timestamp to Firestore for medical review.", "addDoc(collection(db,'users',uid,'alerts'),...)"),
    ("Right to Erasure",        "History screen provides 'Clear All' button that permanently deletes all alert records from Firestore.", "history.html, HistoryScreen.js clearAll()"),
]
for i, row_data in enumerate(priv_data, start=1):
    for c, val in enumerate(row_data):
        privacy_table.rows[i].cells[c].text = val

doc.add_page_break()

# ═══════════════════════════════════════════════════════════════
#  SECTION 5: APPENDIX
# ═══════════════════════════════════════════════════════════════
h(doc, "5. Appendix", level=1)

h(doc, "5.1 System Architecture", level=2)
body(doc, "The following describes the complete data flow of the MedTelemetry system:")
body(doc, "Data Flow — Normal Operation:", bold=True)
numbered(doc, "ESP8266 reads sensor data every loop iteration (heart rate) and every 2 seconds (temperature/humidity).")
numbered(doc, "Every 20 seconds, ESP8266 uploads data to ThingSpeak via HTTP GET: api.thingspeak.com/update?api_key=...&field1=temp&field2=hum&field3=fall&field4=bpm")
numbered(doc, "ThingSpeak stores the data point with an auto-incremented entry_id and UTC timestamp.")
numbered(doc, "Web Dashboard and Mobile App poll ThingSpeak every 15 seconds via HTTPS GET, receiving the latest feed entry in JSON format.")
numbered(doc, "Applications parse field1–field4 and update UI components with the received values.")
numbered(doc, "Authentication state is maintained via Firebase Auth; all Firestore operations include the current user's UID in the document path.")

body(doc, "Data Flow — Fall Event:", bold=True)
numbered(doc, "MPU6050 detects free-fall (<0.40g) → FSM transitions to FREEFALL_SUSPECTED state.")
numbered(doc, "Within 500ms, MPU6050 detects impact (>2.00g) → FSM transitions to FALL_CONFIRMED.")
numbered(doc, "Firmware sets fallFlagForCloud=1, activates buzzer (2kHz), and shows OLED alert.")
numbered(doc, "At next 20-second upload interval, field3=1 is sent to ThingSpeak.")
numbered(doc, "ThingSpeak React webhook fires a POST to Vercel /api/fall-alert endpoint (if configured).")
numbered(doc, "Vercel function sends SMS via Twilio to registered emergency phone numbers.")
numbered(doc, "Web and Mobile apps detect field3=1 in next poll and trigger respective alarms.")
numbered(doc, "Mobile app starts 30-second countdown; if not dismissed, auto-dials primary emergency contact.")
numbered(doc, "Fall event is logged to Firestore with serverTimestamp().")

h(doc, "5.2 File Structure", level=2)
file_data = [
    ("patient_monitor_v2/patient_monitor_v2.ino", "435",  "Embedded firmware — C++ Arduino"),
    ("web_dashboard/index.html",                  "210",  "Login page with Firebase Auth"),
    ("web_dashboard/dashboard.html",              "345",  "Live vitals dashboard with Chart.js"),
    ("web_dashboard/contacts.html",               "289",  "Emergency contacts CRUD"),
    ("web_dashboard/history.html",                "218",  "Alert history timeline"),
    ("web_dashboard/css/styles.css",              "448",  "Glassmorphism design system"),
    ("web_dashboard/js/firebase-config.js",       "75",   "Firebase + ThingSpeak configuration"),
    ("web_dashboard/js/auth.js",                  "95",   "Auth guard and toast utilities"),
    ("web_dashboard/api/fall-alert.js",           "95",   "Vercel serverless Twilio SMS webhook"),
    ("web_dashboard/vercel.json",                 "24",   "Vercel deployment configuration"),
    ("mobile_app/App.js",                         "75",   "React Navigation + auth listener"),
    ("mobile_app/services/firebase.js",           "42",   "Firebase config with AsyncStorage persistence"),
    ("mobile_app/screens/LoginScreen.js",         "142",  "Mobile login/signup UI"),
    ("mobile_app/screens/DashboardScreen.js",     "532",  "Vitals + fall alarm system"),
    ("mobile_app/screens/ContactsScreen.js",      "215",  "Mobile contact management"),
    ("mobile_app/screens/HistoryScreen.js",       "154",  "Mobile alert history"),
]
file_table = doc.add_table(rows=len(file_data)+1, cols=3)
file_table.style = 'Table Grid'
file_headers_row = ["File Path", "Lines", "Description"]
for c, hdr in enumerate(file_headers_row):
    file_table.rows[0].cells[c].text = hdr
    file_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
for i, row_data in enumerate(file_data, start=1):
    for c, val in enumerate(row_data):
        file_table.rows[i].cells[c].text = val
        file_table.rows[i].cells[c].paragraphs[0].runs[0].font.size = Pt(9)

h(doc, "5.3 Clinical Thresholds Reference", level=2)
thresh_table = doc.add_table(rows=6, cols=4)
thresh_table.style = 'Table Grid'
thresh_headers = ["Condition", "Parameter", "Threshold", "Alert Type"]
for c, hdr in enumerate(thresh_headers):
    thresh_table.rows[0].cells[c].text = hdr
    thresh_table.rows[0].cells[c].paragraphs[0].runs[0].bold = True
thresh_data = [
    ("Bradycardia",    "Heart Rate",   "< 50 BPM",    "Warning (Yellow)"),
    ("Tachycardia",    "Heart Rate",   "> 120 BPM",   "Critical (Red)"),
    ("Hypothermia",    "Temperature",  "< 35.0°C",    "Warning (Yellow)"),
    ("Heatstroke",     "Temperature",  ">= 38.0°C",   "Warning (Orange)"),
    ("High Humidity",  "Humidity",     "> 70% RH",    "Warning (Yellow)"),
]
for i, row_data in enumerate(thresh_data, start=1):
    for c, val in enumerate(row_data):
        thresh_table.rows[i].cells[c].text = val

# Save
out_path = r'C:\Users\kunda\OneDrive\Desktop\DATA PRIVACY CASE STUDY\EMBEDDED_PROJECT\MedTelemetry_SRS_IEEE830.docx'
doc.save(out_path)
print(f"SUCCESS: Saved to {out_path}")
