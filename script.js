/**
 * Smart Home AI Controller — Frontend Dashboard
 *
 * Connects to the ESP32 web server over HTTP, polls sensor data,
 * and sends lighting / AC commands. The AC decision is optionally
 * delegated to a Flask-based AI inference server.
 *
 * @see https://github.com/Omar-khecharem/smart-home-ai-controller
 */

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/** @type {string} Base URL of the ESP32 (e.g. http://192.168.1.100) */
let espURL = "";

/** @type {boolean} Whether the dashboard is connected to the ESP32 */
let isConnected = false;

/** @type {Object<string, boolean>} Tracked LED states keyed by LED id */
let ledStates = { led1: false, led2: false };

/** @type {boolean} Current AC unit state */
let acIsOn = false;

/** @type {number} Current AC temperature display value */
let currentACTemp = 22;

/** @type {number[]} Active setInterval IDs (for clean-up) */
let refreshIntervals = [];

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------

/**
 * Attempt to connect to the ESP32 at the address entered in the UI.
 * On success, sensor and LED polling begins.
 */
async function connectToESP32() {
  const ipInput = document.getElementById("espIP").value.trim();
  if (!ipInput) return alert("Please enter an ESP32 IP address");

  espURL = ipInput.startsWith("http") ? ipInput : `http://${ipInput}`;

  try {
    const res = await fetch(`${espURL}/api/status`, { method: "GET" });
    if (!res.ok) throw new Error("Server returned an error");

    updateConnectionStatus(true);

    // Clear old intervals before creating new ones
    refreshIntervals.forEach(clearInterval);
    refreshIntervals = [
      setInterval(fetchSensorData, 3000),
      setInterval(fetchLEDStatus, 5000),
    ];
  } catch (err) {
    updateConnectionStatus(false);
    alert(`Connection error: ${err.message}`);
  }
}

// ---------------------------------------------------------------------------
// Sensor polling
// ---------------------------------------------------------------------------

/**
 * Fetch sensor readings from the ESP32, display them on the dashboard,
 * and optionally query the Flask AI server for an AC decision.
 */
async function fetchSensorData() {
  if (!isConnected) return;

  try {
    const res = await fetch(`${espURL}/api/sensors`);
    const data = await res.json();

    document.getElementById("tempValue").innerText = data.temperature.toFixed(1);
    document.getElementById("humidValue").innerText = data.humidity.toFixed(1);

    const presBadge = document.getElementById("presenceBadge");
    if (presBadge) {
      presBadge.innerText = data.presence === 1 ? "Occupied" : "Empty";
      presBadge.className =
        data.presence === 1 ? "text-emerald-500 font-bold" : "text-slate-400 font-bold";
    }

    const decision = await getAIDecision(data.temperature, data.humidity);
    if (decision !== null && (decision === 1) !== acIsOn) {
      await sendACCommand(decision === 1);
    }
  } catch (err) {
    console.error("Sensor fetch error:", err);
  }
}

/**
 * Call the local Flask AI server and return the predicted AC state.
 *
 * @param {number} temp  Current temperature (°C)
 * @param {number} humidity  Current humidity (%)
 * @returns {Promise<number|null>} 1 = AC ON, 0 = AC OFF, null on failure
 */
async function getAIDecision(temp, humidity) {
  try {
    const res = await fetch("http://localhost:5000/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Temperature: temp, Humidity: humidity, Presence: 0 }),
    });
    const data = await res.json();
    return data.climatiseur != null ? data.climatiseur : null;
  } catch (err) {
    console.error("Flask AI API error:", err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// LED status polling
// ---------------------------------------------------------------------------

/**
 * Fetch the current state of all outputs from the ESP32 and update the UI.
 */
async function fetchLEDStatus() {
  if (!isConnected) return;

  try {
    const res = await fetch(`${espURL}/api/status`);
    const data = await res.json();

    if (data.led1 !== ledStates.led1) updateLEDDisplay("led1", data.led1);
    if (data.led2 !== ledStates.led2) updateLEDDisplay("led2", data.led2);
    if (data.ac !== acIsOn) {
      acIsOn = data.ac;
      updateACDisplay(acIsOn);
    }

    ledStates.led1 = data.led1;
    ledStates.led2 = data.led2;
  } catch (_) {
    // Silently ignore – next poll will retry
  }
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

/**
 * Toggle a specific LED on the ESP32.
 *
 * @param {string} ledId - One of "led1" or "led2"
 */
async function toggleLED(ledId) {
  if (!isConnected) return alert("Not connected to ESP32");
  const newState = !ledStates[ledId];
  await sendLEDCommand(ledId, newState);
}

/**
 * Send an LED state change to the ESP32.
 *
 * @param {string} ledId
 * @param {boolean} state
 */
async function sendLEDCommand(ledId, state) {
  try {
    const res = await fetch(`${espURL}/api/led`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [ledId]: state }),
    });
    if (res.ok) {
      ledStates[ledId] = state;
      updateLEDDisplay(ledId, state);
    }
  } catch (err) {
    console.error("LED command error:", err);
  }
}

/**
 * Toggle the AC unit.  The new state is sent to the ESP32 as the key ``ac``.
 */
async function toggleAC() {
  if (!isConnected) return alert("Not connected to ESP32");
  await sendACCommand(!acIsOn);
}

/**
 * Send an AC state command to the ESP32.
 *
 * @param {boolean} newState - ``true`` to turn the AC ON, ``false`` for OFF
 */
async function sendACCommand(newState) {
  try {
    const res = await fetch(`${espURL}/api/led`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ac: newState }),
    });
    if (res.ok) {
      acIsOn = newState;
      updateACDisplay(acIsOn);
    }
  } catch (err) {
    console.error("AC command error:", err);
  }
}

// ---------------------------------------------------------------------------
// UI update helpers
// ---------------------------------------------------------------------------

/**
 * Update the visual state of a room card for a given LED.
 *
 * @param {string} ledId
 * @param {boolean} state
 */
function updateLEDDisplay(ledId, state) {
  const room = document.getElementById(`room-${ledId}`);
  const btnText = document.getElementById(`room-${ledId}-btn-text`);
  if (!room || !btnText) return;

  if (state) {
    room.classList.add("room-light-on");
    room.classList.remove("room-light-off");
    btnText.innerText = "ON";
    btnText.className = "bg-orange-500 text-white p-2 rounded";
  } else {
    room.classList.add("room-light-off");
    room.classList.remove("room-light-on");
    btnText.innerText = "OFF";
    btnText.className = "bg-slate-200 text-slate-600 p-2 rounded";
  }
}

/**
 * Update the visual state of the AC room card.
 *
 * @param {boolean} state
 */
function updateACDisplay(state) {
  const tempBadge = document.getElementById("ac-temp-val");
  const statusBadge = document.getElementById("ac-badge");
  const acCard = document.getElementById("room-ac");

  if (state) {
    acCard.classList.add("room-light-on");
    acCard.classList.remove("room-light-off");
    statusBadge.innerText = "AC: ON";
    statusBadge.className =
      "bg-blue-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg uppercase";
    tempBadge.innerText = `${currentACTemp}°C`;
    tempBadge.className =
      "bg-blue-100 text-blue-700 px-5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider italic";
  } else {
    acCard.classList.add("room-light-off");
    acCard.classList.remove("room-light-on");
    statusBadge.innerText = "AC: OFF";
    statusBadge.className =
      "bg-slate-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg uppercase";
    tempBadge.innerText = "OFF";
    tempBadge.className =
      "bg-slate-200 text-slate-600 px-5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider";
  }
}

/**
 * Reflect the ESP32 connection status in the header indicator.
 *
 * @param {boolean} connected
 */
function updateConnectionStatus(connected) {
  isConnected = connected;
  const dot = document.getElementById("statusDot");
  const text = document.getElementById("statusText");

  if (connected) {
    dot.style.backgroundColor = "#10b981";
    text.innerText = "Online";
    text.style.color = "#059669";
  } else {
    dot.style.backgroundColor = "#ef4444";
    text.innerText = "Offline";
    text.style.color = "#dc2626";
  }
}
