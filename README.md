<div align="center">
  <img src="https://img.shields.io/badge/ESP32-1.0.6-blue?logo=espressif" alt="ESP32">
  <img src="https://img.shields.io/badge/Python-3.10%2B-blue?logo=python" alt="Python">
  <img src="https://img.shields.io/badge/Flask-2.3%2B-lightgrey?logo=flask" alt="Flask">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8?logo=tailwind-css" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT">
  <br>
  <img src="https://img.shields.io/badge/status-active-success" alt="Active">
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs Welcome">
</div>

<br>

<h1 align="center">🏠 Smart Home AI Controller</h1>

<p align="center">
  <em>An intelligent, AI-powered home automation system that combines an ESP32 microcontroller,
a machine-learning backend, and a modern real-time web dashboard.</em>
</p>

<br>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Hardware Requirements](#-hardware-requirements)
- [Software Requirements](#-software-requirements)
- [Getting Started](#-getting-started)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Set Up the Python Backend](#2-set-up-the-python-backend)
  - [3. Flash the ESP32](#3-flash-the-esp32)
  - [4. Open the Dashboard](#4-open-the-dashboard)
- [Usage Guide](#-usage-guide)
  - [Connecting to the ESP32](#connecting-to-the-esp32)
  - [Manual Device Control](#manual-device-control)
  - [AI-Automated Climate Control](#ai-automated-climate-control)
- [API Reference](#-api-reference)
- [Training Your Own ML Model](#-training-your-own-ml-model)
- [Project Structure](#-project-structure)
- [Customization](#-customization)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

**Smart Home AI Controller** is an end-to-end IoT system that lets you:

1. **Monitor** your home environment in real time — temperature, humidity, and presence detection.
2. **Control** lights and appliances from a beautiful web dashboard.
3. **Automate** climate control using a machine-learning model that decides when to turn the air conditioner on or off based on sensor readings.

The system consists of three main components that communicate over your local WiFi network:

| Component | Technology | Role |
|-----------|-----------|------|
| **ESP32 Firmware** | C++ (Arduino) | Reads sensors, controls relays/LEDs, exposes a REST API |
| **Flask Backend** | Python + scikit-learn | Runs an ML model to make AC ON/OFF predictions |
| **Web Dashboard** | HTML + Tailwind CSS + Vanilla JS | Real-time UI for monitoring and control |

---

## ✨ Features

- **📊 Real-time Sensor Monitoring** — Temperature and humidity displayed live with 3-second polling.
- **🧠 AI-Powered AC Control** — A trained ML model predicts optimal AC state based on temperature, humidity, and presence.
- **💡 Multi-Room Lighting** — Toggle individual room lights with instant visual feedback.
- **🔌 Smart Device Management** — Monitor and control additional appliances (alarm, water heater).
- **🌐 REST API Architecture** — Clean, language-agnostic HTTP endpoints for all hardware interactions.
- **🎨 Beautiful Dashboard** — Modern glass-morphism UI built with Tailwind CSS, fully responsive.
- **🔄 Auto-Sync** — Dashboard state stays in sync with physical hardware via periodic polling.
- **🛡️ CORS Enabled** — Cross-origin requests supported for flexible deployment.
- **📱 Mobile-Friendly** — Responsive design works on phones, tablets, and desktops.

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    LOCAL NETWORK (WiFi)                         │
│                                                                 │
│  ┌──────────────┐    HTTP POST /decision     ┌──────────────┐  │
│  │              │ ◄───────────────────────── │              │  │
│  │   ESP32      │                             │   Flask AI   │  │
│  │  (Firmware)  │                             │   Backend    │  │
│  │              │ ──────────────────────────► │              │  │
│  │  REST API    │    GET /api/sensors         │  port:5000   │  │
│  │  port:80     │    GET /api/status          │              │  │
│  │              │    POST /api/led            └──────────────┘  │
│  └──────┬───────┘                                               │
│         │                                                       │
│         │ HTTP requests                                         │
│         ▼                                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Web Dashboard (Browser)                      │  │
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐  │  │
│  │  │  index.html  │  │  script.js   │  │  Tailwind CSS   │  │  │
│  │  │  (structure) │  │  (logic)     │  │  (styling)      │  │  │
│  │  └─────────────┘  └──────────────┘  └─────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **ESP32** reads sensors (potentiometers for temperature/humidity, switch for presence).
2. **Dashboard** polls the ESP32 every 3 seconds for sensor data (`GET /api/sensors`).
3. **Dashboard** optionally forwards readings to the Flask AI backend (`POST /decision`).
4. **Flask** runs the ML model and returns a prediction (0 = AC OFF, 1 = AC ON).
5. **Dashboard** sends the AI decision to the ESP32 (`POST /api/led` with `{"ac": 1}`).
6. **Dashboard** polls the ESP32 every 5 seconds for output state consistency.

---

## 🔧 Hardware Requirements

| Component | Specification | Approx. Cost |
|-----------|--------------|-------------|
| **ESP32 Development Board** | Any ESP32 (ESP-WROOM-32, NodeMCU-32S, etc.) | $5–$10 |
| **Potentiometer × 2** | 10kΩ linear potentiometer (temperature + humidity simulation) | $2 |
| **Push Button / Switch** | Momentary or toggle switch (presence detection) | $1 |
| **LED × 3** | Standard 5mm LEDs with 220Ω resistors | $1 |
| **Breadboard & Jumper Wires** | For prototyping | $3 |
| **USB Cable** | Micro-USB for power + flashing | $2 |

### Wiring Diagram

```
ESP32 GPIO      Component
───────────     ─────────
GPIO 13   ───── LED1 (Living Room)   → GND via 220Ω
GPIO 12   ───── LED2 (Bedroom)        → GND via 220Ω
GPIO 14   ───── LED3 / AC Relay       → GND via 220Ω
GPIO 34   ───── Potentiometer 1 (Temp)  → 3.3V / GND
GPIO 35   ───── Potentiometer 2 (Humidity) → 3.3V / GND
GPIO 27   ───── Presence Switch         → GND (LOW = present)
3.3V      ───── VCC (sensors)
GND       ───── Common ground
```

---

## 💻 Software Requirements

| Tool | Version | Purpose |
|------|---------|---------|
| **Python** | 3.10+ | Flask backend |
| **Arduino IDE** | 2.x or PlatformIO | ESP32 firmware upload |
| **ESP32 Board Package** | 2.0+ | Board support in Arduino IDE |
| **PIP packages** | See `requirements.txt` | Python dependencies |
| **Web Browser** | Modern (Chrome, Firefox, Edge) | Dashboard |

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Omar-khecharem/smart-home-ai-controller.git
cd smart-home-ai-controller
```

### 2. Set Up the Python Backend

Create a virtual environment and install dependencies:

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

> **Note:** This project requires a pre-trained machine learning model saved as `model.pkl` in the project root. See [Training Your Own ML Model](#-training-your-own-ml-model) for instructions on how to train one.

Start the Flask server:

```bash
python app.py
```

You should see:
```
--- Machine-learning model loaded successfully ---
 * Running on http://0.0.0.0:5000
```

### 3. Flash the ESP32

1. Open `esp32_code.ino` in the Arduino IDE.
2. Install the required libraries via the Library Manager:
   - `WebServer` (built-in with ESP32 board package)
   - `ArduinoJson` by Benoit Blanchon (version 6+)
3. Update the WiFi credentials in the sketch:

   ```cpp
   const char *SSID     = "YourWiFiName";
   const char *PASSWORD = "YourWiFiPassword";
   ```

4. Select your board: **Tools → Board → ESP32 Dev Module**.
5. Select the correct COM port: **Tools → Port**.
6. Click **Upload** (→).
7. Open the **Serial Monitor** (Ctrl+Shift+M, 115200 baud) to see the assigned IP address:

   ```
   ✓ ESP32 ready at http://192.168.1.100
   ```

### 4. Open the Dashboard

Simply open `index.html` in any modern web browser (double-click the file). Or serve it locally:

```bash
# Using Python's built-in HTTP server
python -m http.server 8080
# Then open http://localhost:8080
```

---

## 🎮 Usage Guide

### Connecting to the ESP32

1. Open the dashboard in your browser.
2. Enter the ESP32's IP address in the **"ESP32 IP"** field (top of the page).
3. Click **"Connect"**.
4. The status indicator turns green and shows **"Online"** when connected.

> **Troubleshooting:** Ensure your computer and ESP32 are on the same WiFi network. Check the ESP32 Serial Monitor for the correct IP address.

### Manual Device Control

- **Lighting:** Click the central button on any room card to toggle its light ON/OFF.
- **Air Conditioner:** Click the temperature display button on the AC card to toggle.
- **Emergency Stop:** The red button at the bottom right can be wired to cut all power (hardware-dependent).

### AI-Automated Climate Control

The AI automation works out of the box once:

1. The Flask backend is running (`python app.py`).
2. The dashboard is connected to the ESP32.

Every 3 seconds, the dashboard:

1. Reads sensor data from the ESP32.
2. Sends it to the Flask AI backend.
3. Automatically adjusts the AC based on the AI's recommendation.

To disable AI automation, simply stop the Flask server — the dashboard will continue to work for manual control.

---

## 📖 API Reference

Comprehensive API documentation is available in [`API.md`](./API.md).

### Quick Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/status` | Get current output states and presence |
| `GET` | `/api/sensors` | Get temperature, humidity, presence |
| `POST` | `/api/led` | Set LED / AC states |
| `POST` | `/decision` | (Flask) Get AI prediction |

---

## 🧠 Training Your Own ML Model

The Flask backend expects a `model.pkl` file containing a scikit-learn compatible classifier with `predict()` method. The model should be trained on three features:

| Feature | Type | Range | Description |
|---------|------|-------|-------------|
| `Temperature` | float | 0 – 50 °C | Ambient temperature |
| `Humidity` | float | 0 – 100 % | Relative humidity |
| `Presence` | int | 0 or 1 | Room occupancy |

**Target:** Binary classification — `1` = AC ON, `0` = AC OFF.

### Example Training Script

```python
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier

# Sample training data
data = pd.DataFrame({
    "Temperature": [18, 22, 30, 35, 20, 28, 40, 15],
    "Humidity":    [65, 55, 45, 30, 70, 50, 20, 80],
    "Presence":    [1, 0, 1, 1, 0, 1, 1, 0],
    "AC":          [0, 0, 1, 1, 0, 1, 1, 0],  # Target
})

X = data[["Temperature", "Humidity", "Presence"]]
y = data["AC"]

model = RandomForestClassifier(n_estimators=50, random_state=42)
model.fit(X, y)

joblib.dump(model, "model.pkl")
print("✅ model.pkl saved!")
```

Place the generated `model.pkl` in the project root, then restart the Flask server.

---

## 📁 Project Structure

```
smart-home-ai-controller/
├── app.py                  # Flask AI inference server
├── esp32_code.ino          # ESP32 firmware (Arduino sketch)
├── index.html              # Web dashboard (Tailwind CSS)
├── script.js               # Dashboard logic & API client
├── requirements.txt        # Python dependencies
├── model.pkl               # ML model (not tracked in git)
├── README.md               # This file
├── API.md                  # Full API documentation
├── ARCHITECTURE.md         # Detailed architecture guide
├── CONTRIBUTING.md         # Contribution guidelines
└── .gitignore              # Git ignore rules
```

---

## 🎨 Customization

### Changing the Dashboard Theme

The dashboard uses Tailwind CSS via CDN. To customize colors, fonts, or layout, edit the Tailwind classes in `index.html`. For a production setup, consider [installing Tailwind via npm](https://tailwindcss.com/docs/installation) and building a custom CSS file.

### Adding New Rooms or Devices

1. Add a new room card in `index.html` (copy an existing `.grid-cols-2 > div` block).
2. If it's a controllable device, add its state to `script.js`:
   - Extend `ledStates` with the new key.
   - Add a polling check in `fetchLEDStatus()`.
   - Add a toggle function or reuse `sendLEDCommand()`.
3. Update the ESP32 firmware: add the new GPIO pin and its handler in `handleLedControl()`.

### Changing Sensor Simulation

The ESP32 maps potentiometer readings to:

- **Temperature:** `(analogRead / 4095) × 50` → 0 – 50 °C
- **Humidity:** `(analogRead / 4095) × 100` → 0 – 100 %

Replace the potentiometer with actual I²C sensors (e.g., DHT22, BME280) for real-world readings.

---

## 🤝 Contributing

Contributions are welcome! Please see [`CONTRIBUTING.md`](./CONTRIBUTING.md) for detailed guidelines.

**Quick steps:**
1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes (`git commit -m 'Add amazing feature'`).
4. Push to the branch (`git push origin feature/amazing-feature`).
5. Open a Pull Request.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details (or use it freely without one).

---

<div align="center">
  <sub>Built with ❤️ by <a href="https://github.com/Omar-khecharem">Omar Khecharem</a></sub>
  <br>
  <sub>SmartHouse v2.1 | IoT Ecosystem 2026</sub>
</div>
