from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
import pandas as pd

app = Flask(__name__)
CORS(app)

# Gestion du chemin du modèle
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")

model = None

def load_model():
    global model
    if os.path.exists(MODEL_PATH):
        try:
            model = joblib.load(MODEL_PATH)
            print("--- Modèle chargé avec succès ---")
        except Exception as e:
            print(f"Erreur lecture .pkl : {e}")
    else:
        print(f"CRITIQUE : Fichier '{MODEL_PATH}' introuvable.")

load_model()

@app.route("/decision", methods=["POST"])
@app.route("/decision", methods=["POST"])
def decision():
    data = request.get_json()
    if not data:
        return jsonify({"error": "JSON vide ou mauvais Content-Type"}), 400

    try:
        # On vérifie la présence de chaque clé
        t_val = data.get("Temperature")
        h_val = data.get("Humidity")
        p_val = data.get("Presence")

        # Si l'un des trois est manquant (None)
        if t_val is None or h_val is None or p_val is None:
            return jsonify({
                "error": "Donnée manquante",
                "reçu": data,
                "attendu": ["Temperature", "Humidity", "Presence"]
            }), 400

        # Conversion
        temp = float(t_val)
        humid = float(h_val)
        pres = int(p_val)

        # DataFrame et Prédiction
        df = pd.DataFrame([[temp, humid, pres]], 
                          columns=['Temperature', 'Humidity', 'Presence'])
        
        prediction = model.predict(df)

        return jsonify({
            "climatiseur": int(prediction[0]),
            "status": "success"
        })

    except Exception as e:
        return jsonify({"error": f"Erreur de conversion : {str(e)}"}), 400
    

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True, use_reloader=False)