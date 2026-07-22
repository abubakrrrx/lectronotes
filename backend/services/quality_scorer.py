import pandas as pd
import numpy as np
import tensorflow as tf
from tensorflow import keras
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pickle
import os

# ─── 1. LOAD & PREPARE DATASET ───────────────────────────────────────────────

def prepare_dataset(csv_path="backend/models/ted_main.csv"):
    print("Loading TED Talks dataset...")
    df = pd.read_csv(csv_path)

    # drop rows with missing values
    df = df.dropna(subset=["views", "comments", "duration", "languages", "description"])

    # ── feature engineering ──
    df["words_per_minute"] = df["duration"] / 60
    df["engagement_ratio"] = df["comments"] / (df["views"] + 1)
    df["language_reach"]   = df["languages"] / df["languages"].max()
    df["desc_length"]      = df["description"].apply(lambda x: len(str(x).split()))
    df["views_normalized"] = df["views"] / df["views"].max()

    # ── label: quality score ──
    # top 33% views = Good (2), middle = Average (1), bottom = Poor (0)
    df["quality"] = pd.qcut(df["views"], q=3, labels=[0, 1, 2])
    df["quality"] = df["quality"].astype(int)

    features = [
        "words_per_minute",
        "engagement_ratio",
        "language_reach",
        "desc_length",
        "views_normalized"
    ]

    X = df[features].values
    y = df["quality"].values

    print(f"Dataset loaded: {len(df)} samples, {len(features)} features")
    print(f"Class distribution: Poor={sum(y==0)}, Average={sum(y==1)}, Good={sum(y==2)}")

    return X, y, features

# ─── 2. BUILD TENSORFLOW ANN ─────────────────────────────────────────────────

def build_ann(input_dim):
    model = keras.Sequential([
        # input layer
        keras.layers.Input(shape=(input_dim,)),

        # hidden layer 1
        keras.layers.Dense(64, activation="relu"),
        keras.layers.BatchNormalization(),
        keras.layers.Dropout(0.3),

        # hidden layer 2
        keras.layers.Dense(32, activation="relu"),
        keras.layers.BatchNormalization(),
        keras.layers.Dropout(0.2),

        # hidden layer 3
        keras.layers.Dense(16, activation="relu"),

        # output layer — 3 classes
        keras.layers.Dense(3, activation="softmax")
    ])

    model.compile(
        optimizer="adam",
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"]
    )

    model.summary()
    return model

# ─── 3. TRAIN & EVALUATE ─────────────────────────────────────────────────────

def train_model(csv_path="backend/models/ted_main.csv"):
    X, y, features = prepare_dataset(csv_path)

    # train/test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # normalize features
    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test  = scaler.transform(X_test)

    # build ANN
    model = build_ann(input_dim=X_train.shape[1])

    # callbacks
    early_stop = keras.callbacks.EarlyStopping(
        monitor="val_loss", patience=10, restore_best_weights=True
    )
    reduce_lr = keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.5, patience=5
    )

    print("\nTraining ANN...")
    history = model.fit(
        X_train, y_train,
        epochs=100,
        batch_size=32,
        validation_split=0.2,
        callbacks=[early_stop, reduce_lr],
        verbose=1
    )

    # evaluate
    loss, accuracy = model.evaluate(X_test, y_test, verbose=0)
    print(f"\nTest Accuracy: {accuracy*100:.2f}%")
    print(f"Test Loss:     {loss:.4f}")

    # save model and scaler
    model.save("backend/models/quality_ann.h5")
    with open("backend/models/scaler.pkl", "wb") as f:
        pickle.dump(scaler, f)

    print("Model saved to backend/models/quality_ann.h5")
    return history, accuracy

# ─── 4. PREDICT QUALITY OF NEW LECTURE ───────────────────────────────────────

def predict_quality(transcript: str) -> dict:
    # load saved model and scaler
    model  = keras.models.load_model("backend/models/quality_ann.h5")
    with open("backend/models/scaler.pkl", "rb") as f:
        scaler = pickle.load(f)

    # extract features from transcript
    words    = transcript.split()
    sentences = [s for s in transcript.split(".") if s.strip()]

    words_per_minute  = len(words) / max(1, len(transcript) / 1000)
    engagement_ratio  = len(set(words)) / max(1, len(words))  # vocabulary richness
    language_reach    = 0.5   # default
    desc_length       = len(sentences)
    views_normalized  = 0.5   # default

    features = np.array([[
        words_per_minute,
        engagement_ratio,
        language_reach,
        desc_length,
        views_normalized
    ]])

    features_scaled = scaler.transform(features)
    prediction      = model.predict(features_scaled, verbose=0)

    quality_labels = ["Poor", "Average", "Good"]
    predicted_class = np.argmax(prediction[0])
    confidence      = float(prediction[0][predicted_class])

    return {
        "quality":     quality_labels[predicted_class],
        "confidence":  round(confidence * 100, 2),
        "scores": {
            "Poor":    round(float(prediction[0][0]) * 100, 2),
            "Average": round(float(prediction[0][1]) * 100, 2),
            "Good":    round(float(prediction[0][2]) * 100, 2)
        },
        "features": {
            "vocabulary_richness": round(engagement_ratio, 3),
            "words_per_minute":    round(words_per_minute, 1),
            "sentence_count":      desc_length
        }
    }