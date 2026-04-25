import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import classification_report, roc_auc_score, f1_score, accuracy_score
import joblib
import json
import os
from datetime import datetime

# Paths
DATA_PATH = os.path.join(os.path.dirname(__file__), 'data', 'fraud_dataset.csv')
MODEL_DIR = os.path.join(os.path.dirname(__file__), 'models')
ISO_FOREST_PATH = os.path.join(MODEL_DIR, 'iso_forest.pkl')
RF_MODEL_PATH = os.path.join(MODEL_DIR, 'rf_model.pkl')
SCALER_PATH = os.path.join(MODEL_DIR, 'scaler.pkl')
METRICS_PATH = os.path.join(MODEL_DIR, 'metrics.json')

def train_models():
    # 1. Load data
    if not os.path.exists(DATA_PATH):
        print(f"Error: Data file not found at {DATA_PATH}. Please run generate_dataset.py first.")
        return

    print(f"Loading data from {DATA_PATH}...")
    df = pd.read_csv(DATA_PATH)
    
    # 2. Features and Target
    X = df.drop('fraud', axis=1)
    y = df['fraud']
    
    print(f"Dataset Stats: {len(df)} samples, {sum(y)} fraud cases ({sum(y)/len(df):.2%})")

    # 3. Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    # 4. Scaling
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # 5. Train Random Forest (Supervised)
    # Using class_weight='balanced' to handle imbalance
    print("Training Random Forest Classifier...")
    rf_model = RandomForestClassifier(
        n_estimators=200, 
        max_depth=20, 
        min_samples_split=5, 
        class_weight='balanced',
        random_state=42, 
        n_jobs=-1
    )
    rf_model.fit(X_train_scaled, y_train)
    
    # 6. Train Isolation Forest (Unsupervised/Anomaly)
    print("Training Isolation Forest Anomaly Detector...")
    # We calibrate contamination based on the actual fraud rate in the training set
    fraud_rate = np.mean(y_train)
    iso_forest = IsolationForest(
        n_estimators=150, 
        contamination=float(fraud_rate), 
        random_state=42, 
        n_jobs=-1
    )
    iso_forest.fit(X_train_scaled)
    
    # 7. Evaluate
    print("Evaluating models...")
    rf_pred = rf_model.predict(X_test_scaled)
    rf_proba = rf_model.predict_proba(X_test_scaled)[:, 1]
    
    # Isolation forest provides +1 for normal, -1 for anomaly
    iso_pred = iso_forest.predict(X_test_scaled)
    iso_pred_binary = np.where(iso_pred == -1, 1, 0)
    # Distance to hyper-plane as a score
    iso_score = -iso_forest.score_samples(X_test_scaled) 
    
    # Metrics
    metrics = {
        "trained_at": datetime.now().isoformat(),
        "random_forest": {
            "accuracy": float(accuracy_score(y_test, rf_pred)),
            "f1_score": float(f1_score(y_test, rf_pred)),
            "precision": float(classification_report(y_test, rf_pred, output_dict=True)['1.0']['precision']),
            "recall": float(classification_report(y_test, rf_pred, output_dict=True)['1.0']['recall']),
            "auc": float(roc_auc_score(y_test, rf_proba))
        },
        "isolation_forest": {
            "f1_score": float(f1_score(y_test, iso_pred_binary)),
            "auc": float(roc_auc_score(y_test, iso_score))
        },
        "dataset": {
            "total_samples": len(df),
            "fraud_rate": float(fraud_rate)
        }
    }
    
    print("\n--- PERFORMANCE SUMMARY ---")
    print(f"Random Forest F1-Score: {metrics['random_forest']['f1_score']:.4f}")
    print(f"Random Forest AUC: {metrics['random_forest']['auc']:.4f}")
    print(f"Isolation Forest AUC: {metrics['isolation_forest']['auc']:.4f}")
    print("---------------------------\n")

    # 8. Save
    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(rf_model, RF_MODEL_PATH)
    joblib.dump(iso_forest, ISO_FOREST_PATH)
    joblib.dump(scaler, SCALER_PATH)
    
    with open(METRICS_PATH, 'w') as f:
        json.dump(metrics, f, indent=4)
        
    print(f"Models and metrics saved to {MODEL_DIR}")

if __name__ == "__main__":
    train_models()
