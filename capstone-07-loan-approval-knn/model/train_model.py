"""
Capstone 7: K-Nearest Neighbors for Loan Approval Prediction
Loads train.csv, preprocesses missing values & categorical encodings,
splits 80/20, scales features, trains default & tuned KNN models,
evaluates accuracy & confusion matrices, plots visualizations, and
saves model artifacts for the FastAPI backend.
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "train.csv"
ARTIFACT_PATH = BASE_DIR / "knn_artifacts.joblib"
METRICS_PATH = BASE_DIR / "model_metrics.json"
CM_PLOT_PATH = BASE_DIR / "confusion_matrices.png"
K_PLOT_PATH = BASE_DIR / "k_tuning_curve.png"

NUMERICAL_COLS = [
    "ApplicantIncome",
    "CoapplicantIncome",
    "LoanAmount",
    "Loan_Amount_Term",
    "Credit_History",
]
CATEGORICAL_COLS = [
    "Gender",
    "Married",
    "Dependents",
    "Education",
    "Self_Employed",
    "Property_Area",
]
FEATURE_ORDER = [
    "Gender",
    "Married",
    "Dependents",
    "Education",
    "Self_Employed",
    "ApplicantIncome",
    "CoapplicantIncome",
    "LoanAmount",
    "Loan_Amount_Term",
    "Credit_History",
    "Property_Area",
]


def main() -> None:
    # 1. Load dataset and display first few rows
    df = pd.read_csv(DATA_PATH)
    print(f"Dataset shape: {df.shape}")
    print("\nFirst 5 rows:")
    print(df.head())

    # 2. Data Preprocessing
    print("\nMissing values before imputation:")
    print(df.isnull().sum())

    # Drop identifier column
    df = df.drop(columns=["Loan_ID"])

    # Fill numerical columns with median, categorical columns with mode
    medians: dict[str, float] = {}
    for col in NUMERICAL_COLS:
        median_val = float(df[col].median())
        medians[col] = median_val
        df[col] = df[col].fillna(median_val)

    modes: dict[str, str] = {}
    for col in CATEGORICAL_COLS:
        mode_val = str(df[col].mode()[0])
        modes[col] = mode_val
        df[col] = df[col].fillna(mode_val)

    print("\nMissing values after imputation:")
    print(df.isnull().sum().to_dict())

    # Encode categorical variables into numerical values
    encoders: dict[str, LabelEncoder] = {}
    encoding_maps: dict[str, dict[str, int]] = {}
    for col in CATEGORICAL_COLS + ["Loan_Status"]:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col].astype(str))
        encoders[col] = le
        encoding_maps[col] = {
            str(cls): int(idx) for idx, cls in enumerate(le.classes_)
        }

    print("\nCategorical encodings:")
    for col, mapping in encoding_maps.items():
        print(f"  {col}: {mapping}")

    # Split 80% training and 20% testing
    X = df[FEATURE_ORDER]
    y = df["Loan_Status"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"\nTrain size: {len(X_train)}, Test size: {len(X_test)}")

    # Standardize features using StandardScaler
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # 3. Train Default KNN Model (n_neighbors=5)
    default_knn = KNeighborsClassifier()
    default_knn.fit(X_train_scaled, y_train)
    default_pred = default_knn.predict(X_test_scaled)
    default_acc = float(accuracy_score(y_test, default_pred))
    default_cm = confusion_matrix(y_test, default_pred)

    print("\n--- Default KNN Model (n_neighbors=5) ---")
    print(f"Accuracy: {default_acc:.4f}")
    print("Confusion Matrix:")
    print(default_cm)
    print(classification_report(y_test, default_pred, target_names=["Rejected (N)", "Approved (Y)"]))

    # Experiment with different values of k
    k_candidates = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21]
    k_experiment: list[dict[str, float | int]] = []
    print("--- Experimenting with k values ---")
    for k in k_candidates:
        model_k = KNeighborsClassifier(n_neighbors=k)
        model_k.fit(X_train_scaled, y_train)
        pred_k = model_k.predict(X_test_scaled)
        acc_k = float(accuracy_score(y_test, pred_k))
        k_experiment.append({"k": k, "test_accuracy": round(acc_k, 4)})
        print(f"  k={k:2d} -> Test Accuracy: {acc_k:.4f}")

    # 4. Hyperparameter Tuning for n_neighbors via GridSearchCV
    param_grid = {"n_neighbors": list(range(1, 26))}
    grid = GridSearchCV(
        KNeighborsClassifier(),
        param_grid=param_grid,
        cv=5,
        scoring="accuracy",
        n_jobs=-1,
    )
    grid.fit(X_train_scaled, y_train)
    best_k = int(grid.best_params_["n_neighbors"])
    best_cv_acc = float(grid.best_score_)
    tuned_knn: KNeighborsClassifier = grid.best_estimator_

    # 5. Model Evaluation for Tuned KNN
    tuned_pred = tuned_knn.predict(X_test_scaled)
    tuned_acc = float(accuracy_score(y_test, tuned_pred))
    tuned_cm = confusion_matrix(y_test, tuned_pred)

    print(f"\n--- Tuned KNN Model (Best n_neighbors={best_k}, 5-fold CV={best_cv_acc:.4f}) ---")
    print(f"Test Accuracy: {tuned_acc:.4f}")
    print("Confusion Matrix:")
    print(tuned_cm)
    print(classification_report(y_test, tuned_pred, target_names=["Rejected (N)", "Approved (Y)"]))

    # 6. Visualization: Confusion Matrices for Default & Tuned KNN
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.6), dpi=150)
    labels = ["Rejected (N)", "Approved (Y)"]

    sns.heatmap(
        default_cm,
        annot=True,
        fmt="d",
        cmap="Blues",
        cbar=False,
        xticklabels=labels,
        yticklabels=labels,
        ax=axes[0],
    )
    axes[0].set_title(f"Default KNN (k=5)\nAccuracy: {default_acc:.4f}")
    axes[0].set_xlabel("Predicted")
    axes[0].set_ylabel("Actual")

    sns.heatmap(
        tuned_cm,
        annot=True,
        fmt="d",
        cmap="Greens",
        cbar=False,
        xticklabels=labels,
        yticklabels=labels,
        ax=axes[1],
    )
    axes[1].set_title(f"Tuned KNN (k={best_k})\nAccuracy: {tuned_acc:.4f}")
    axes[1].set_xlabel("Predicted")
    axes[1].set_ylabel("Actual")

    plt.tight_layout()
    plt.savefig(CM_PLOT_PATH)
    plt.close(fig)

    # Visualization: k vs Accuracy curve
    fig_k, ax_k = plt.subplots(figsize=(8, 4.2), dpi=150)
    ks = [item["k"] for item in k_experiment]
    accs = [item["test_accuracy"] for item in k_experiment]
    ax_k.plot(ks, accs, marker="o", linewidth=2, color="#1d4ed8")
    ax_k.axvline(best_k, color="#15803d", linestyle="--", label=f"Best CV k={best_k}")
    ax_k.set_title("KNN Test Accuracy Across k Values")
    ax_k.set_xlabel("n_neighbors (k)")
    ax_k.set_ylabel("Test Accuracy")
    ax_k.set_xticks(ks)
    ax_k.grid(True, alpha=0.3)
    ax_k.legend()
    plt.tight_layout()
    plt.savefig(K_PLOT_PATH)
    plt.close(fig_k)

    # Save artifacts for FastAPI backend
    joblib.dump(
        {
            "default_model": default_knn,
            "tuned_model": tuned_knn,
            "scaler": scaler,
            "encoders": encoders,
            "encoding_maps": encoding_maps,
            "feature_order": FEATURE_ORDER,
            "medians": medians,
            "modes": modes,
        },
        ARTIFACT_PATH,
    )

    metrics_payload = {
        "dataset": {
            "total_rows": int(len(df)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "features": FEATURE_ORDER,
        },
        "default_knn": {
            "n_neighbors": 5,
            "accuracy": round(default_acc, 4),
            "confusion_matrix": default_cm.tolist(),
        },
        "tuned_knn": {
            "n_neighbors": best_k,
            "cv_accuracy": round(best_cv_acc, 4),
            "accuracy": round(tuned_acc, 4),
            "confusion_matrix": tuned_cm.tolist(),
        },
        "k_experiment": k_experiment,
        "encoding_maps": encoding_maps,
    }
    METRICS_PATH.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")
    print(f"\nSaved artifacts to {ARTIFACT_PATH.name} and {METRICS_PATH.name}")


if __name__ == "__main__":
    main()
