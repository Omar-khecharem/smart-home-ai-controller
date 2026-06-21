/**
 * Smart Home AI Controller — ESP32 Firmware
 *
 * Provides a REST API over WiFi that allows a web dashboard to:
 *   - Read sensor data  (temperature, humidity, presence)
 *   - Read / write output states  (LED1, LED2, AC)
 *
 * Pin mapping
 * -----------
 *   LED1 (Living room)  …   GPIO 13
 *   LED2 (Bedroom)      …   GPIO 12
 *   AC  (Air conditioner) … GPIO 14
 *   Temp sensor (pot)   …   ADC1_CH0 (GPIO 34)
 *   Humidity sensor (pot)   … ADC1_CH1 (GPIO 35)
 *   Presence switch      …   GPIO 27  (INPUT_PULLUP, LOW = present)
 *
 * @see https://github.com/Omar-khecharem/smart-home-ai-controller
 */

#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>

// ======================== Configuration =============================

const char *SSID     = "YOUR_WIFI_SSID";
const char *PASSWORD = "YOUR_WIFI_PASSWORD";

// Output pins
const uint8_t LED_PIN_1  = 13;   // Living room light
const uint8_t LED_PIN_2  = 12;   // Bedroom light
const uint8_t LED_PIN_AC = 14;   // Air conditioner relay / LED

// Input pins
const uint8_t PIN_TEMP     = 34;  // Potentiometer → temperature (0‑50 °C)
const uint8_t PIN_HUMIDITY = 35;  // Potentiometer → humidity   (0‑100 %)
const uint8_t PIN_PRESENCE = 27;  // Switch          → 0 = present, 1 = empty

// ======================== Global state ==============================

WebServer server(80);

bool led1State = false;
bool led2State = false;
bool acState   = false;

// ======================== Setup =====================================

void setup() {
  Serial.begin(115200);

  pinMode(LED_PIN_1,  OUTPUT);
  pinMode(LED_PIN_2,  OUTPUT);
  pinMode(LED_PIN_AC, OUTPUT);
  pinMode(PIN_PRESENCE, INPUT_PULLUP);

  WiFi.begin(SSID, PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("✓ ESP32 ready at http://");
  Serial.println(WiFi.localIP());

  // --- HTTP routes ---
  server.on("/api/status",  HTTP_GET,   handleStatus);
  server.on("/api/sensors", HTTP_GET,   handleSensors);
  server.on("/api/led",     HTTP_POST,  handleLedControl);
  server.on("/api/led",     HTTP_OPTIONS, handleCORS);

  server.begin();
}

// ======================== Main loop =================================

void loop() {
  server.handleClient();
}

// ======================== CORS preflight ============================

/**
 * Respond to CORS preflight (OPTIONS) requests so the browser
 * dashboard can talk to the ESP32 from a different origin.
 */
void handleCORS() {
  server.sendHeader("Access-Control-Allow-Origin",  "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  server.send(200);
}

// ======================== GET /api/status ===========================

/**
 * Return the current state of all outputs and the presence sensor.
 *
 * Response body (JSON):
 *   { "led1": false, "led2": false, "ac": false, "presence": 0 }
 */
void handleStatus() {
  StaticJsonDocument<256> doc;
  doc["led1"]     = led1State;
  doc["led2"]     = led2State;
  doc["ac"]       = acState;
  doc["presence"] = digitalRead(PIN_PRESENCE) == LOW ? 1 : 0;

  String body;
  serializeJson(doc, body);
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", body);
}

// ======================== GET /api/sensors ==========================

/**
 * Return simulated temperature, humidity and presence state.
 *
 * The two potentiometers are mapped onto sensible ranges:
 *   Temperature  0 … 50 °C
 *   Humidity     0 … 100 %
 *
 * Response body (JSON):
 *   { "temperature": 25.4, "humidity": 60.2, "presence": 1 }
 */
void handleSensors() {
  StaticJsonDocument<256> doc;
  doc["temperature"] = (analogRead(PIN_TEMP)     / 4095.0) * 50.0;
  doc["humidity"]    = (analogRead(PIN_HUMIDITY) / 4095.0) * 100.0;
  doc["presence"]    = digitalRead(PIN_PRESENCE) == LOW ? 1 : 0;

  String body;
  serializeJson(doc, body);
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", body);
}

// ======================== POST /api/led =============================

/**
 * Set one or more outputs by sending a JSON body.
 *
 * Request body (JSON — any combination of keys):
 *   { "led1": true, "led2": false, "ac": true }
 *
 * Response body (JSON):
 *   { "status": "ok" }
 */
void handleLedControl() {
  server.sendHeader("Access-Control-Allow-Origin", "*");

  if (!server.hasArg("plain")) {
    server.send(400, "application/json", R"({"error":"no body"})");
    return;
  }

  StaticJsonDocument<256> doc;
  DeserializationError err = deserializeJson(doc, server.arg("plain"));
  if (err) {
    server.send(400, "application/json", R"({"error":"invalid JSON"})");
    return;
  }

  if (doc.containsKey("led1")) {
    led1State = doc["led1"];
    digitalWrite(LED_PIN_1, led1State);
  }
  if (doc.containsKey("led2")) {
    led2State = doc["led2"];
    digitalWrite(LED_PIN_2, led2State);
  }
  if (doc.containsKey("ac")) {
    acState = doc["ac"];
    digitalWrite(LED_PIN_AC, acState);
  }

  server.send(200, "application/json", R"({"status":"ok"})");
}
