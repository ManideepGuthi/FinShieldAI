import numpy as np
import pandas as pd
import os

def generate_fraud_dataset(n_samples=200000, output_path='data/fraud_dataset.csv'):
    """
    Generates a high-quality synthetic fraud dataset with realistic correlations.
    Features: amount, distance_from_home, distance_from_last_transaction, 
              ratio_to_median_purchase_price, used_chip, used_pin_number, online_order
    """
    print(f"Generating {n_samples} high-quality samples...")
    
    # 1. Initialize data
    np.random.seed(42)
    
    # Fraud Rate: 5% (more realistic than 15% for credit cards, but high enough for training)
    fraud_rate = 0.05
    n_fraud = int(n_samples * fraud_rate)
    n_safe = n_samples - n_fraud
    
    # --- SAFE TRANSACTIONS ---
    safe_amount = np.random.gamma(shape=2, scale=500, size=n_safe) # Log-normal type distribution
    safe_dist_home = np.random.exponential(scale=15, size=n_safe)
    safe_dist_last = np.random.exponential(scale=5, size=n_safe)
    safe_ratio = safe_amount / 500.0
    safe_chip = np.random.choice([0, 1], size=n_safe, p=[0.1, 0.9])
    safe_pin = np.random.choice([0, 1], size=n_safe, p=[0.2, 0.8])
    safe_online = np.random.choice([0, 1], size=n_safe, p=[0.6, 0.4])
    
    # --- FRAUD TRANSACTIONS ---
    # Pattern A: Large Amount, No Security (30%)
    n_fraud_a = int(n_fraud * 0.3)
    fraud_a_amount = np.random.uniform(50000, 500000, n_fraud_a)
    fraud_a_dist_home = np.random.normal(20, 10, n_fraud_a)
    fraud_a_dist_last = np.random.normal(5, 2, n_fraud_a)
    fraud_a_chip = np.zeros(n_fraud_a)
    fraud_a_pin = np.zeros(n_fraud_a)
    
    # Pattern B: Travel Fraud (High Distance, Normal Amount) (30%)
    n_fraud_b = int(n_fraud * 0.3)
    fraud_b_amount = np.random.normal(2000, 1000, n_fraud_b)
    fraud_b_dist_home = np.random.uniform(500, 5000, n_fraud_b)
    fraud_b_dist_last = np.random.uniform(100, 1000, n_fraud_b)
    fraud_b_chip = np.random.choice([0, 1], size=n_fraud_b)
    fraud_b_pin = np.random.choice([0, 1], size=n_fraud_b)
    
    # Pattern C: Online Velocity/Phishing (40%)
    n_fraud_c = n_fraud - n_fraud_a - n_fraud_b
    fraud_c_amount = np.random.exponential(scale=5000, size=n_fraud_c)
    fraud_c_dist_home = np.random.exponential(scale=10, size=n_fraud_c)
    fraud_c_dist_last = np.random.exponential(scale=2, size=n_fraud_c)
    fraud_c_chip = np.zeros(n_fraud_c) # No chip in online
    fraud_c_pin = np.zeros(n_fraud_c) # No pin in standard online phishing
    
    fraud_amount = np.concatenate([fraud_a_amount, fraud_b_amount, fraud_c_amount])
    fraud_dist_home = np.concatenate([fraud_a_dist_home, fraud_b_dist_home, fraud_c_dist_home])
    fraud_dist_last = np.concatenate([fraud_a_dist_last, fraud_b_dist_last, fraud_c_dist_last])
    fraud_chip = np.concatenate([fraud_a_chip, fraud_b_chip, fraud_c_chip])
    fraud_pin = np.concatenate([fraud_a_pin, fraud_b_pin, fraud_c_pin])
    fraud_online = np.ones(n_fraud)
    
    # Combine and Shuffle
    amounts = np.concatenate([safe_amount, fraud_amount])
    dist_home = np.concatenate([safe_dist_home, fraud_dist_home])
    dist_last = np.concatenate([safe_dist_last, fraud_dist_last])
    ratios = amounts / 500.0 # Normalized ratio
    chips = np.concatenate([safe_chip, fraud_chip])
    pins = np.concatenate([safe_pin, fraud_pin])
    onlines = np.concatenate([safe_online, fraud_online])
    targets = np.concatenate([np.zeros(n_safe), np.ones(n_fraud)])
    
    df = pd.DataFrame({
        'amount': amounts,
        'distance_from_home': dist_home,
        'distance_from_last_transaction': dist_last,
        'ratio_to_median_purchase_price': ratios,
        'used_chip': chips,
        'used_pin_number': pins,
        'online_order': onlines,
        'fraud': targets
    })
    
    # Add noise to ratios to make it non-linear
    df['ratio_to_median_purchase_price'] *= np.random.uniform(0.8, 1.2, len(df))
    
    # Shuffle
    df = df.sample(frac=1).reset_index(drop=True)
    
    # Save
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"Dataset saved to {output_path} ({len(df)} rows)")

if __name__ == "__main__":
    generate_fraud_dataset()
