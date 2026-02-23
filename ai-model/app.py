from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.preprocessing import StandardScaler
import joblib
import os

app = Flask(__name__)
CORS(app)

# Initialize models (in production, load from saved files)
# For demo purposes, we'll train on startup with synthetic data
print("Training fraud detection models...")

# Generate synthetic training data
np.random.seed(42)
n_samples = 10000

# Features: amount, distance_from_home, distance_from_last_transaction, 
# ratio_to_median_purchase_price, used_chip, used_pin_number, online_order
data = {
    'amount': np.random.exponential(200, n_samples),
    'distance_from_home': np.random.exponential(50, n_samples),
    'distance_from_last_transaction': np.random.exponential(20, n_samples),
    'ratio_to_median_purchase_price': np.random.exponential(1, n_samples),
    'used_chip': np.random.randint(0, 2, n_samples),
    'used_pin_number': np.random.randint(0, 2, n_samples),
    'online_order': np.random.randint(0, 2, n_samples)
}

df = pd.DataFrame(data)

# Create labels for training (0 = normal, 1 = fraud)
# Higher amounts, larger distances, etc. are more likely to be fraud
fraud_prob = (
    (df['amount'] > 500).astype(int) * 0.3 +
    (df['distance_from_home'] > 100).astype(int) * 0.3 +
    (df['ratio_to_median_purchase_price'] > 2).astype(int) * 0.4
)
labels = (fraud_prob + np.random.random(n_samples) * 0.3 > 0.5).astype(int)

# Train Isolation Forest
iso_forest = IsolationForest(
    n_estimators=100,
    contamination=0.1,
    random_state=42
)
iso_forest.fit(df)

# Train Random Forest
rf_model = RandomForestClassifier(
    n_estimators=100,
    max_depth=10,
    random_state=42
)
rf_model.fit(df, labels)

# Train scaler
scaler = StandardScaler()
scaler.fit(df)

print("Models trained successfully!")

def extract_features(transaction_data):
    """Extract features from transaction data"""
    features = [
        transaction_data.get('amount', 0),
        transaction_data.get('distance_from_home', 0),
        transaction_data.get('distance_from_last_transaction', 0),
        transaction_data.get('ratio_to_median_purchase_price', 1),
        transaction_data.get('used_chip', 0),
        transaction_data.get('used_pin_number', 0),
        transaction_data.get('online_order', 0)
    ]
    return np.array(features).reshape(1, -1)

def get_fraud_reasons(features, feature_names):
    """Generate explainable reasons for fraud detection"""
    reasons = []
    
    if features[0][0] > 500:
        reasons.append("Unusually high transaction amount")
    if features[0][1] > 100:
        reasons.append("Transaction location far from home address")
    if features[0][2] > 50:
        reasons.append("Unusual distance from last transaction")
    if features[0][3] > 2:
        reasons.append("Amount significantly higher than normal purchases")
    if features[0][4] == 0 and features[0][5] == 0:
        reasons.append("No chip or PIN verification used")
    if features[0][6] == 1 and features[0][0] > 200:
        reasons.append("High-value online transaction")
    
    return reasons if reasons else ["Normal transaction pattern"]

@app.route('/predict', methods=['POST'])
def predict():
    """Predict fraud probability for a transaction"""
    try:
        data = request.get_json()
        
        # Extract features
        features = extract_features(data)
        
        # Scale features
        features_scaled = scaler.transform(features)
        
        # Isolation Forest prediction (-1 for fraud, 1 for normal)
        iso_pred = iso_forest.predict(features_scaled)[0]
        iso_score = -iso_forest.score_samples(features_scaled)[0]  # Convert to fraud score (0-1)
        
        # Random Forest prediction
        rf_pred = rf_model.predict(features_scaled)[0]
        rf_proba = rf_model.predict_proba(features_scaled)[0][1]  # Probability of fraud
        
        # Combine predictions (weighted average)
        fraud_score = int((iso_score * 0.4 + rf_proba * 0.6) * 100)
        
        # Determine status
        if fraud_score >= 70:
            status = 'fraud'
        elif fraud_score >= 40:
            status = 'suspicious'
        else:
            status = 'safe'
        
        # Get explainable reasons
        reasons = get_fraud_reasons(features, ['amount', 'distance_from_home', 
                                               'distance_from_last_transaction',
                                               'ratio_to_median_purchase_price',
                                               'used_chip', 'used_pin_number', 
                                               'online_order'])
        
        return jsonify({
            'success': True,
            'fraud_score': fraud_score,
            'status': status,
            'reasons': reasons,
            'model_predictions': {
                'isolation_forest': 'fraud' if iso_pred == -1 else 'normal',
                'random_forest': 'fraud' if rf_pred == 1 else 'normal'
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/batch-predict', methods=['POST'])
def batch_predict():
    """Predict fraud for multiple transactions"""
    try:
        transactions = request.get_json()
        results = []
        
        for transaction in transactions:
            features = extract_features(transaction)
            features_scaled = scaler.transform(features)
            
            iso_pred = iso_forest.predict(features_scaled)[0]
            iso_score = -iso_forest.score_samples(features_scaled)[0]
            rf_pred = rf_model.predict(features_scaled)[0]
            rf_proba = rf_model.predict_proba(features_scaled)[0][1]
            
            fraud_score = int((iso_score * 0.4 + rf_proba * 0.6) * 100)
            
            if fraud_score >= 70:
                status = 'fraud'
            elif fraud_score >= 40:
                status = 'suspicious'
            else:
                status = 'safe'
            
            results.append({
                'transaction_id': transaction.get('id'),
                'fraud_score': fraud_score,
                'status': status
            })
        
        return jsonify({
            'success': True,
            'results': results
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'models': {
            'isolation_forest': 'trained',
            'random_forest': 'trained'
        }
    })

@app.route('/model-info', methods=['GET'])
def model_info():
    """Get model information"""
    return jsonify({
        'models': {
            'isolation_forest': {
                'n_estimators': 100,
                'contamination': 0.1,
                'purpose': 'Anomaly detection'
            },
            'random_forest': {
                'n_estimators': 100,
                'max_depth': 10,
                'purpose': 'Classification'
            }
        },
        'features': [
            'amount',
            'distance_from_home',
            'distance_from_last_transaction',
            'ratio_to_median_purchase_price',
            'used_chip',
            'used_pin_number',
            'online_order'
        ]
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
