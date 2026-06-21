# 🏗 Architecture Guide

This document provides a deep dive into the system architecture, component interactions, and design decisions.

---

## 1. System Overview

The Smart Home AI Controller follows a **three-tier architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Tier                         │
│              (Web Browser / Dashboard)                       │
│                                                             │
│   index.html  ←──────  script.js  ──────→  Tailwind CSS     │
│   (structure)          (logic)              (styling)        │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP (fetch API)
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                     Application Tier                         │
│                                                             │
│   ┌─────────────────┐        ┌─────────────────────────┐    │
│   │   ESP32 Server  │        │    Flask AI Server       │    │
│   │   (C++)         │        │    (Python)               │    │
│   │                 │        │                           │    │
│   │  REST API :80   │        │  /decision  :5000         │    │
│   └────────┬────────┘        └────────────┬──────────────┘    │
│            │                              │                    │
└────────────┼──────────────────────────────┼──────────────────┘
             │                              │
             ▼                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Data Tier                               │
│                                                             │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│   │ Potentiometer│  │ Potentiometer│  │ Presence Switch  │  │
│   │ (Temp)       │  │ (Humidity)   │  │                  │  │
│   └──────────────┘  └──────────────┘  └──────────────────┘  │
│                                                             │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│   │   LED 1      │  │   LED 2      │  │  AC Relay/LED    │  │
│   │ (Living)     │  │ (Bedroom)    │  │                  │  │
│   └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Component Breakdown

### 2.1 Web Dashboard (`index.html` + `script.js`)

**Technology:** Vanilla JavaScript (ES6), Tailwind CSS via CDN

**Responsibilities:**
- Render the house layout with room cards
- Poll the ESP32 for sensor and status data
- Send user commands to the ESP32
- Optionally relay sensor data to the Flask AI server
- Update UI in response to state changes

**Key Design Decisions:**
- **No build step**: The dashboard uses Tailwind via CDN so it works by opening `index.html` directly — no npm, no webpack, no build tools.
- **Polling over WebSockets**: Keeps the ESP32 firmware simple (no WebSocket library needed) at the cost of slight latency. Polling intervals (3s / 5s) balance responsiveness and network load.
- **Separation of concerns**: `index.html` defines structure, `script.js` contains all logic. This makes the code testable and maintainable.

### 2.2 ESP32 Firmware (`esp32_code.ino`)

**Technology:** Arduino framework (C++), ESP32 board package

**Responsibilities:**
- Read analog sensors (potentiometers) for temperature and humidity
- Read digital input (switch) for presence detection
- Control digital outputs (LEDs / relays)
- Host an HTTP REST server on port 80

**Key Design Decisions:**
- **Single-threaded, cooperative multitasking**: The `loop()` function calls `server.handleClient()` — the ESP32's WiFi stack handles concurrency.
- **Static JSON documents**: Uses `StaticJsonDocument<256>` to allocate JSON buffers on the stack, avoiding heap fragmentation.
- **No authentication**: The system is designed for a local trusted network. In production, add a WiFi captive portal or HTTPS with certificates.
- **Pull-up resistor on presence pin**: `INPUT_PULLUP` means `LOW` = switch pressed = person present, `HIGH` = no presence.

### 2.3 Flask AI Server (`app.py`)

**Technology:** Python 3.10+, Flask 2.3, scikit-learn (via joblib), pandas

**Responsibilities:**
- Load a pre-trained machine-learning model from disk
- Accept POST requests with sensor data
- Run inference and return a binary decision (AC ON / OFF)

**Key Design Decisions:**
- **Stateless**: The model is loaded once at startup and reused for all requests. No session state is maintained.
- **Simple binary classification**: The ML model predicts only one output (AC state), keeping the model small and fast.
- **Fallback behavior**: If the model file is missing or corrupted, the server logs an error but continues running. The dashboard will simply not receive AI decisions and will default to manual control.

---

## 3. Data Flow Sequences

### 3.1 Dashboard → ESP32 → Sensors

```
Browser                    ESP32
  │                          │
  │  GET /api/sensors        │
  │─────────────────────────►│
  │                          │
  │  200 {temp, hum, pres}   │
  │◄─────────────────────────│
  │                          │
```

### 3.2 Dashboard → ESP32 → Outputs

```
Browser                    ESP32
  │                          │
  │  POST /api/led           │
  │  {"led1": true}          │
  │─────────────────────────►│
  │                          │  digitalWrite(LED_PIN_1, HIGH)
  │  200 {"status":"ok"}     │
  │◄─────────────────────────│
  │                          │
```

### 3.3 Full AI Automation Cycle

```
Browser                    ESP32              Flask AI
  │                          │                    │
  │  GET /api/sensors        │                    │
  │─────────────────────────►│                    │
  │◄─────────────────────────│                    │
  │  {temp: 30, hum: 45}    │                    │
  │                          │                    │
  │  POST /decision          │                    │
  │  {Temp:30, Hum:45,...}   │                    │
  │──────────────────────────────────────────────►│
  │                          │                    │  model.predict()
  │◄──────────────────────────────────────────────│
  │  {"climatiseur": 1}      │                    │
  │                          │                    │
  │  POST /api/led           │                    │
  │  {"ac": true}            │                    │
  │─────────────────────────►│                    │
  │◄─────────────────────────│                    │
  │                          │                    │
  │  GET /api/status         │                    │
  │─────────────────────────►│                    │
  │◄─────────────────────────│                    │
  │  {ac: true} → UI sync    │                    │
```

---

## 4. REST API Layer

| Endpoint | Method | Request | Response | Component |
|----------|--------|---------|----------|-----------|
| `/api/status` | `GET` | — | `{led1, led2, ac, presence}` | ESP32 |
| `/api/sensors` | `GET` | — | `{temperature, humidity, presence}` | ESP32 |
| `/api/led` | `POST` | `{led1?, led2?, ac?}` | `{"status":"ok"}` | ESP32 |
| `/api/led` | `OPTIONS` | — | CORS headers | ESP32 |
| `/decision` | `POST` | `{Temperature, Humidity, Presence}` | `{climatiseur, status}` | Flask |

---

## 5. Machine Learning Pipeline

```
┌──────────┐    ┌──────────┐    ┌──────────────┐    ┌──────────┐
│  Sensor  │───►│  Feature │───►│     ML       │───►│  Output  │
│  Data    │    │  Vector  │    │  Classifier   │    │  Decision│
└──────────┘    └──────────┘    └──────────────┘    └──────────┘

Features:      [Temperature, Humidity, Presence]
Classifier:    Any sklearn-compatible model (RFC, SVC, etc.)
Output:        0 = AC OFF, 1 = AC ON
```

The model is loaded at Flask startup via `joblib.load()`. Feature vectors are assembled into a pandas DataFrame before prediction.

---

## 6. Security Considerations

> **⚠️ Important:** This system is designed for **local, trusted networks only**.

| Risk | Mitigation |
|------|-----------|
| Unauthorized ESP32 access | Keep on isolated VLAN; no authentication implemented |
| Model poisoning | Validate model provenance; train on trusted data |
| DOS on Flask server | No built-in rate limiting; add nginx reverse proxy for production |
| CORS policy | ESP32 allows all origins (`*`); OK for local network |
| Plaintext WiFi credentials | Hardcoded in firmware; use `WiFiManager` library for production |

---

## 7. Performance Characteristics

| Metric | Value |
|--------|-------|
| ESP32 sensor poll interval | 100ms (limited by `analogRead`) |
| HTTP response time (ESP32) | < 10ms (direct GPIO access) |
| ML inference time | < 5ms (RandomForest with 50 trees) |
| Dashboard poll interval | 3s (sensors), 5s (outputs) |
| Maximum concurrent clients | Limited by ESP32 heap (~10–20) |

---

## 8. Extension Points

The architecture is designed to be extended:

- **Add new sensors**: Wire to free ADC pins, add fields in `handleSensors()`
- **Add new actuators**: Wire to free GPIO pins, add keys in `handleLedControl()`
- **Add new ML features**: Extend the DataFrame columns and retrain the model
- **Replace polling with MQTT**: Swap `WebServer` for `PubSubClient` and use an MQTT broker
- **Add a database**: Insert a SQLite/InfluxDB layer between the ESP32 and dashboard for historical data
- **Add voice control**: Integrate with a Web Speech API or a cloud assistant

---

## 9. Technology Choices Rationale

| Choice | Rationale |
|--------|-----------|
| **Vanilla JS** | Zero build step; works by opening `index.html` directly |
| **Tailwind via CDN** | Utility-first CSS without npm/webpack |
| **Arduino framework** | Most accessible for embedded beginners |
| **Flask** | Lightweight, no ORM, perfect for a single-endpoint ML server |
| **joblib** | Standard scikit-learn serialization; fast NumPy array I/O |
| **Polling** | HTTP polling is simpler than WebSockets on ESP32; adequate for home automation |
