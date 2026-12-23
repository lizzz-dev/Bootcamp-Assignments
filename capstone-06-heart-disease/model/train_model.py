"""Train a scikit-learn Logistic Regression pipeline on heart.csv and export
both heart_model.joblib and model_params.json for exact Next.js inference.

Important dataset note (verified against UCI Cleveland clinical averages):
In the Kaggle johnsmith88/heart-disease-dataset CSV, `target == 0` corresponds
to patients WITH heart disease (older, higher BP, higher exercise-induced angina
exang=0.55 vs 0.13, higher ST depression oldpeak=1.60 vs 0.57, more fluoroscopy
vessels ca=1.16 vs 0.37). We remap `disease = (target == 0).astype(int)` so the
exported model outputs P(High Risk / Heart Disease Present).
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

HERE = Path(__file__).resolve().parent
DATA_PATH = HERE / "heart.csv"
JOBLIB_PATH = HERE / "heart_model.joblib"
PARAMS_PATH = HERE / "model_params.json"

NUMERIC_FEATURES = ["age", "trestbps", "chol", "thalach", "oldpeak"]
CATEGORICAL_FEATURES = ["sex", "cp", "fbs", "restecg", "exang", "slope", "ca", "thal"]
ALL_FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES


def main() -> None:
    raw = pd.read_csv(DATA_PATH)
    raw_rows = len(raw)

    # Remove exact duplicate rows present in the Kaggle copy of UCI Cleveland
    df = raw.drop_duplicates().reset_index(drop=True)

    # Verify thal/ca out-of-range placeholder codes cleanly via median/mode handling
    # (In this UCI export, ca=4 and thal=0 are rare missing-value placeholders.)
    df["ca"] = df["ca"].replace(4, np.nan)
    df["thal"] = df["thal"].replace(0, np.nan)

    # Quick clinical sanity check before remapping target
    means = df.groupby("target")[["age", "exang", "oldpeak", "ca", "thalach"]].mean()
    print("Raw target means (confirming Kaggle inversion):")
    print(means.round(2))
    assert means.loc[0, "oldpeak"] > means.loc[1, "oldpeak"], "Expected target=0 to have higher ST depression"
    assert means.loc[0, "ca"] > means.loc[1, "ca"], "Expected target=0 to have more blocked vessels"

    X = df[ALL_FEATURES].copy()
    y = (df["target"] == 0).astype(int)  # 1 = High Risk (heart disease present)

    numeric_pipe = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_pipe = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_pipe, NUMERIC_FEATURES),
            ("cat", categorical_pipe, CATEGORICAL_FEATURES),
        ]
    )
    pipeline = Pipeline(
        [
            ("preprocessor", preprocessor),
            ("classifier", LogisticRegression(max_iter=1000, C=1.0, random_state=42)),
        ]
    )

    pipeline.fit(X, y)
    joblib.dump(pipeline, JOBLIB_PATH)

    # Extract exact fitted parameters for deterministic zero-latency TypeScript inference
    fitted_pre: ColumnTransformer = pipeline.named_steps["preprocessor"]
    fitted_num: Pipeline = fitted_pre.named_transformers_["num"]
    fitted_cat: Pipeline = fitted_pre.named_transformers_["cat"]
    clf: LogisticRegression = pipeline.named_steps["classifier"]

    num_medians = {
        col: float(val)
        for col, val in zip(NUMERIC_FEATURES, fitted_num.named_steps["imputer"].statistics_)
    }
    num_means = {
        col: float(val)
        for col, val in zip(NUMERIC_FEATURES, fitted_num.named_steps["scaler"].mean_)
    }
    num_scales = {
        col: float(val)
        for col, val in zip(NUMERIC_FEATURES, fitted_num.named_steps["scaler"].scale_)
    }

    encoder: OneHotEncoder = fitted_cat.named_steps["encoder"]
    cat_modes = {
        col: int(val)
        for col, val in zip(CATEGORICAL_FEATURES, fitted_cat.named_steps["imputer"].statistics_)
    }
    cat_categories = {
        col: [int(v) for v in cats]
        for col, cats in zip(CATEGORICAL_FEATURES, encoder.categories_)
    }

    feature_names: list[str] = []
    for col in NUMERIC_FEATURES:
        feature_names.append(col)
    for col, cats in cat_categories.items():
        for cat in cats:
            feature_names.append(f"{col}_{cat}")

    coefs = [float(c) for c in clf.coef_[0]]
    intercept = float(clf.intercept_[0])
    assert len(coefs) == len(feature_names), "Coefficient length mismatch"

    params = {
        "model_type": "sklearn.linear_model.LogisticRegression",
        "dataset": "johnsmith88/heart-disease-dataset (UCI Cleveland, deduplicated)",
        "raw_rows": raw_rows,
        "unique_rows": int(len(df)),
        "disease_positive_count": int(y.sum()),
        "disease_negative_count": int((y == 0).sum()),
        "target_note": "Remapped Kaggle target==0 -> disease=1 (High Risk) after verifying clinical means.",
        "threshold": 0.5,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "numeric_imputer_medians": num_medians,
        "numeric_scaler_means": num_means,
        "numeric_scaler_scales": num_scales,
        "categorical_imputer_modes": cat_modes,
        "categorical_categories": cat_categories,
        "feature_names": feature_names,
        "coefficients": coefs,
        "intercept": intercept,
    }
    PARAMS_PATH.write_text(json.dumps(params, indent=2), encoding="utf-8")

    # Sanity-check parity on textbook Low Risk vs High Risk cases
    test_cases = pd.DataFrame(
        [
            {
                "name": "Low-Risk Profile",
                "age": 41, "sex": 0, "cp": 2, "trestbps": 112, "chol": 188,
                "fbs": 0, "restecg": 1, "thalach": 176, "exang": 0,
                "oldpeak": 0.0, "slope": 2, "ca": 0, "thal": 2,
            },
            {
                "name": "High-Risk Profile",
                "age": 63, "sex": 1, "cp": 0, "trestbps": 152, "chol": 274,
                "fbs": 1, "restecg": 0, "thalach": 122, "exang": 1,
                "oldpeak": 2.6, "slope": 1, "ca": 2, "thal": 3,
            },
        ]
    )
    probs = pipeline.predict_proba(test_cases[ALL_FEATURES])[:, 1]
    for idx, row in test_cases.iterrows():
        # Manual calculation matching TypeScript runtime
        z = intercept
        for i, col in enumerate(NUMERIC_FEATURES):
            val = float(row[col])
            scaled = (val - num_means[col]) / num_scales[col]
            z += coefs[i] * scaled
        offset = len(NUMERIC_FEATURES)
        for col in CATEGORICAL_FEATURES:
            v = int(row[col])
            for cat in cat_categories[col]:
                if v == cat:
                    z += coefs[offset]
                offset += 1
        manual_p = float(1.0 / (1.0 + np.exp(-z)))
        diff = abs(manual_p - float(probs[idx]))
        assert diff < 1e-12, f"Parity mismatch: {diff}"
        label = "High Risk" if manual_p >= 0.5 else "Low Risk"
        print(f"  {row['name']}: P(High Risk)={manual_p:.4f} -> {label} (sklearn parity diff={diff:.2e})")

    print(f"\nSaved {JOBLIB_PATH.name} and {PARAMS_PATH.name} ({len(df)} unique rows, {len(feature_names)} encoded features).")


if __name__ == "__main__":
    main()
