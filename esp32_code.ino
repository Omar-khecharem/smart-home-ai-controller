#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>

// ==================== CONFIGURATION ====================
const char *ssid = "ENIG_ETUDIANT";
const char *password = "etu123456";

// Broches ESP32
const int LED_PIN_1 = 13;    // Salon
const int LED_PIN_2 = 12;    // Chambre
const int LED_PIN_AC = 14;   // LED 3 (Climatiseur) - NOUVEAU
const int SENSOR_PIN_1 = 34; // Temp (Pot)
const int SENSOR_PIN_2 = 35; // Humid (Pot)
const int PRESENCE_PIN = 27; // Switch Présence (0/1) - NOUVEAU

WebServer server(80);

bool led1_state = false;
bool led2_state = false;
bool ac_state = false; 

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN_1, OUTPUT);
  pinMode(LED_PIN_2, OUTPUT);
  pinMode(LED_PIN_AC, OUTPUT);
  pinMode(PRESENCE_PIN, INPUT_PULLUP); 
  
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  
  Serial.println("\n✓ IP: " + WiFi.localIP().toString());

  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/sensors", HTTP_GET, handleSensors);
  server.on("/api/led", HTTP_POST, handleLedControl);
  server.on("/api/led", HTTP_OPTIONS, handleCORS);
  server.begin();
}

void loop() { server.handleClient(); }

void handleCORS() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  server.send(200);
}

void handleStatus() {
  DynamicJsonDocument doc(256);
  doc["led1"] = led1_state;
  doc["led2"] = led2_state;
  doc["ac"] = ac_state;
  doc["presence"] = digitalRead(PRESENCE_PIN) == LOW ? 1 : 0; // Lecture switch

  String response;
  serializeJson(doc, response);
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", response);
}

void handleSensors() {
  DynamicJsonDocument doc(256);
  doc["temperature"] = (analogRead(SENSOR_PIN_1) / 4095.0) * 50.0;
  doc["humidity"] = (analogRead(SENSOR_PIN_2) / 4095.0) * 100.0;
  doc["presence"] = digitalRead(PRESENCE_PIN) == LOW ? 1 : 0;

  String response;
  serializeJson(doc, response);
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", response);
}

void handleLedControl() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  if (server.hasArg("plain")) {
    DynamicJsonDocument doc(256);
    deserializeJson(doc, server.arg("plain"));

    if (doc.containsKey("led1")) { led1_state = doc["led1"]; digitalWrite(LED_PIN_1, led1_state); }
    if (doc.containsKey("led2")) { led2_state = doc["led2"]; digitalWrite(LED_PIN_2, led2_state); }
    if (doc.containsKey("ac"))   { ac_state = doc["ac"]; digitalWrite(LED_PIN_AC, ac_state); }

    server.send(200, "application/json", "{\"status\":\"ok\"}");
  }
}