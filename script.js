let espURL = "";
let isConnected = false;
let ledStates = { led1: false, led2: false };
let refreshIntervals = []; // Pour stopper les boucles proprement

// 1. Connexion à l'ESP32
async function connectToESP32() {
    const ipInput = document.getElementById("espIP").value.trim();
    if (!ipInput) return alert("❌ IP requise");

    espURL = ipInput.startsWith("http") ? ipInput : `http://${ipInput}`;
    
    try {
        const response = await fetch(`${espURL}/api/status`, { method: "GET" });
        if (!response.ok) throw new Error("Réponse serveur incorrecte");

        updateConnectionStatus(true);
        
        // Nettoyer les anciens intervalles avant d'en créer de nouveaux
        refreshIntervals.forEach(clearInterval);
        refreshIntervals = [
            setInterval(fetchSensorData, 3000),
            setInterval(fetchLEDStatus, 5000) // On espace un peu pour éviter les collisions
        ];

    } catch (error) {
        updateConnectionStatus(false);
        alert("Erreur de connexion : " + error.message);
    }
}

// 2. Appel à ton API Flask (Intelligence Artificielle)
async function getAIDecision(temp, humidity) {
    try {
        const res = await fetch("http://localhost:5000/decision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ temperature: temp, humidity: humidity })
        });
        const data = await res.json();
        return data.climatiseur; // Retourne 0 ou 1
    } catch (error) {
        console.error("Erreur API Flask:", error);
        return null;
    }
}

// 3. Récupérer capteurs + Décision IA + Action ESP32
// Mise à jour de fetchSensorData pour inclure la présence
async function fetchSensorData() {
    if (!isConnected) return;
    try {
        const response = await fetch(`${espURL}/api/sensors`);
        const data = await response.json();

        document.getElementById("tempValue").innerText = data.temperature.toFixed(1);
        document.getElementById("humidValue").innerText = data.humidity.toFixed(1);

        // --- GESTION PRÉSENCE UI ---
        // On suppose que tu as un élément avec l'ID 'presenceBadge' dans ton HTML
        const presBadge = document.getElementById("presenceBadge");
        if(presBadge) {
            presBadge.innerText = data.presence === 1 ? "Présence Détectée" : "Vide";
            presBadge.className = data.presence === 1 ? "text-emerald-500 font-bold" : "text-slate-400 font-bold";
        }

        const decision = await getAIDecision(data.temperature, data.humidity);
        // Si l'IA décide pour l'AC (souvent lié à led1 ou une clé spécifique)
        if (decision !== null && (decision === 1) !== acIsOn) {
            await toggleAC(); // Synchronise l'AC avec la décision IA
        }
    } catch (e) { console.error("Erreur capteurs:", e); }
}

// Mise à jour de fetchLEDStatus pour inclure l'AC (LED3)
async function fetchLEDStatus() {
    if (!isConnected) return;
    try {
        const response = await fetch(`${espURL}/api/status`);
        const data = await response.json();
        
        if (data.led1 !== ledStates.led1) updateLEDDisplay("led1", data.led1);
        if (data.led2 !== ledStates.led2) updateLEDDisplay("led2", data.led2);
        if (data.ac !== acIsOn) {
            acIsOn = data.ac;
            updateACDisplay(acIsOn);
        }
        
        ledStates.led1 = data.led1;
        ledStates.led2 = data.led2;
    } catch (e) {}
}

// toggleAC envoie maintenant la clé "ac" attendue par l'ESP32
async function toggleAC() {
    if (!isConnected) return alert("Non connecté à l'ESP32");
    const newState = !acIsOn;

    try {
        const response = await fetch(`${espURL}/api/led`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ac: newState }), 
        });

        if (response.ok) {
            acIsOn = newState;
            updateACDisplay(acIsOn);
        }
    } catch (e) { console.error("Erreur commande AC:", e); }
}

// 4. Fonction unique pour envoyer les commandes LED
async function sendLEDRequest(ledId, state) {
    try {
        const response = await fetch(`${espURL}/api/led`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [ledId]: state }),
        });
        if (response.ok) {
            ledStates[ledId] = state;
            updateLEDDisplay(ledId, state);
        }
    } catch (e) {
        console.error("Erreur envoi LED:", e);
    }
}

async function fetchLEDStatus() {
    if (!isConnected) return;
    try {
        const response = await fetch(`${espURL}/api/status`);
        const data = await response.json();
        
        // On ne met à jour l'UI que si l'état a changé pour éviter les clignotements
        if (data.led1 !== ledStates.led1) updateLEDDisplay("led1", data.led1);
        if (data.led2 !== ledStates.led2) updateLEDDisplay("led2", data.led2);
        
        ledStates.led1 = data.led1;
        ledStates.led2 = data.led2;
    } catch (e) {}
}

async function toggleLED(ledId) {
    if (!isConnected) return alert("Non connecté à l'ESP32");
    const newState = !ledStates[ledId];
    await sendLEDRequest(ledId, newState);
}

// --- Fonctions UI (Inchangées mais optimisées) ---

function updateLEDDisplay(ledId, state) {
    const room = document.getElementById(`room-${ledId}`);
    const btnText = document.getElementById(`room-${ledId}-btn-text`);
    if (!room || !btnText) return;

    if (state) {
        room.classList.add("room-light-on");
        room.classList.remove("room-light-off");
        btnText.innerText = "Allumé";
        btnText.className = "bg-orange-500 text-white p-2 rounded"; // Exemple simplifié
    } else {
        room.classList.add("room-light-off");
        room.classList.remove("room-light-on");
        btnText.innerText = "Éteint";
        btnText.className = "bg-slate-200 text-slate-600 p-2 rounded";
    }
}

function updateConnectionStatus(connected) {
    isConnected = connected;
    const dot = document.getElementById("statusDot");
    const text = document.getElementById("statusText");
    
    if (connected) {
        dot.style.backgroundColor = "#10b981"; // Emerald-500
        text.innerText = "En Ligne";
        text.style.color = "#059669"; // Emerald-600
    } else {
        dot.style.backgroundColor = "#ef4444"; // Red-500
        text.innerText = "Hors Ligne";
        text.style.color = "#dc2626"; // Red-600
    }
}

// CRITIQUE : Il faut déclarer ces variables à l'extérieur de la fonction
let acIsOn = false; // Par défaut éteint au chargement
let currentACTemp = 22;

async function toggleAC() {
    // 1. Vérification de la connexion comme pour les autres
    if (!isConnected) {
        alert("Action impossible : Non connecté à l'ESP32");
        return;
    }

    const newState = !acIsOn;

    // 2. Envoi de la commande à l'ESP (on utilise l'API existante /api/led ou crée /api/ac)
    try {
        const response = await fetch(`${espURL}/api/led`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ac: newState }), // Envoie l'état de l'AC
        });

        if (response.ok) {
            acIsOn = newState;
            updateACDisplay(acIsOn);
        }
    } catch (e) {
        console.error("Erreur commande AC:", e);
    }
}

function updateACDisplay(state) {
    const tempBadge = document.getElementById('ac-temp-val');
    const statusBadge = document.getElementById('ac-badge');
    const acCard = document.getElementById('room-ac');

    if (state) {
        // État ON - On utilise les styles "Light On" pour la cohérence
        acCard.classList.add("room-light-on");
        acCard.classList.remove("room-light-off");
        
        statusBadge.innerText = "Clim: ON";
        statusBadge.className = "bg-blue-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg uppercase";
        
        tempBadge.innerText = `${currentACTemp}°C`;
        tempBadge.className = "bg-blue-100 text-blue-700 px-5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider italic";
    } else {
        // État OFF
        acCard.classList.add("room-light-off");
        acCard.classList.remove("room-light-on");
        
        statusBadge.innerText = "Clim: OFF";
        statusBadge.className = "bg-slate-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg uppercase";
        
        tempBadge.innerText = "OFF";
        tempBadge.className = "bg-slate-200 text-slate-600 px-5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider";
    }
}
