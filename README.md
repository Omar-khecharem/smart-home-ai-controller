# Smart Home AI Controller

An intelligent IoT home automation system powered by ESP32, machine learning, and real-time web dashboard.

## Components

- **Backend**: Flask API with AI decision-making (`app.py`)
- **Frontend**: Modern web dashboard with Tailwind CSS (`index.html`, `script.js`)
- **Hardware**: ESP32 microcontroller with sensor integration (`esp32_code.ino`)
- **ML Model**: Predictive model for HVAC and device control (`model.pkl`)

## Quick Start

1. Install dependencies: `pip install -r requirements.txt`
2. Run Flask server: `python app.py`
3. Open dashboard: `http://localhost:5000`
4. Configure ESP32 IP in the dashboard to connect

## Features

- Real-time sensor monitoring (temperature, humidity)
- AI-powered climate control automation
- Multi-room lighting control
- Smart device management
- Live dashboard with responsive design
