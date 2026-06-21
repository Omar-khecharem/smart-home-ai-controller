"""
Smart Home AI Controller — Flask Backend

Provides an AI-powered REST API that accepts sensor readings
(temperature, humidity, presence) and returns an AC ON/OFF prediction
using a pre-trained machine learning model.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
import pandas as pd

app = Flask(__name__)
CORS(app)

# ---------------------------------------------------------------------------
# Model loading
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

_model = None


def load_model() -> None:
    """Load the pre-trained ML model from disk.

    The model must be a ``.pkl`` file produced by ``joblib.dump()`` and
    reside in the same directory as this file.
    """
    global _model
    if os.path.exists(MODEL_PATH):
        try:
            _model = joblib.load(MODEL_PATH)
            print("--- Machine-learning model loaded successfully ---")
        except Exception as exc:
            print(f"Error reading model.pkl: {exc}")
    else:
        print(f"FATAL: model file '{MODEL_PATH}' not found — AI decisions "
              f"will be unavailable.")


load_model()


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/decision", methods=["POST"])
def decision():
    """Accept sensor data and return an AC control decision.

    **Request body** (JSON)::

        {
            "Temperature": 25.4,
            "Humidity":    60.2,
            "Presence":    1
        }

    **Response** (JSON)::

        {
            "climatiseur": 1,       # 1 → AC ON, 0 → AC OFF
            "status":      "success"
        }

    Returns ``400`` when required fields are missing or malformed.
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Empty JSON or wrong Content-Type"}), 400

    t_val = data.get("Temperature")
    h_val = data.get("Humidity")
    p_val = data.get("Presence")

    if t_val is None or h_val is None or p_val is None:
        return jsonify({
            "error": "Missing sensor data field(s)",
            "received": data,
            "expected": ["Temperature", "Humidity", "Presence"]
        }), 400

    try:
        temp = float(t_val)
        humid = float(h_val)
        pres = int(p_val)

        df = pd.DataFrame(
            [[temp, humid, pres]],
            columns=["Temperature", "Humidity", "Presence"],
        )
        prediction = _model.predict(df)

        return jsonify({
            "climatiseur": int(prediction[0]),
            "status": "success",
        })

    except Exception as exc:
        return jsonify({"error": f"Conversion error: {exc}"}), 400


# ---------------------------------------------------------------------------
# Entry-point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True, use_reloader=False)