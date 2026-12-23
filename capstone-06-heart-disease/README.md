# Cardiac Risk Screening — Next.js + Logistic Regression

Full-stack heart disease risk screening web application pairing a **Next.js 15** clinical intake interface with a **scikit-learn Logistic Regression** model trained on the Kaggle/UCI Cleveland Heart Disease dataset (`heart.csv`).

## Architecture

1. **ML Training Pipeline (`model/train_model.py`)**:
   - Loads `model/heart.csv` (`1,025` rows, `14` columns from `johnsmith88/heart-disease-dataset`).
   - Removes exact duplicates (`302` unique UCI Cleveland patient records) and replaces rare placeholder codes (`ca=4`, `thal=0`) with `NaN` for imputation.
   - Preprocesses via `ColumnTransformer`:
     - Numeric (`age`, `trestbps`, `chol`, `thalach`, `oldpeak`): `SimpleImputer(median)` → `StandardScaler()`
     - Categorical (`sex`, `cp`, `fbs`, `restecg`, `exang`, `slope`, `ca`, `thal`): `SimpleImputer(most_frequent)` → `OneHotEncoder(handle_unknown="ignore")`
   - Trains `sklearn.linear_model.LogisticRegression(max_iter=1000, random_state=42)` and saves:
     - `model/heart_model.joblib` (standard scikit-learn artifact)
     - `model/model_params.json` (exact fitted weights, intercept, imputer stats, scaler stats, and categories for zero-latency TypeScript inference verified to `0.00e+00` parity with `sklearn`)
2. **Next.js API Route (`POST /api/predict`)**:
   - Validates all 13 clinical inputs and runs the exact Logistic Regression sigmoid equation, returning `High Risk` or `Low Risk`, estimated probability, and the top 6 contributing log-odds factors.
3. **Clinical Intake UI (`src/components/risk-screening-app.tsx`)**:
   - Clean, flat neutral clinician interface grouping demographics, vitals/labs, ECG/exercise stress test, and imaging fields, with one-click sample profiles (`Low-Risk`, `Borderline`, `High-Risk`) and clear probability/factor readout.

> **Important Dataset Label Note:** In the Kaggle `johnsmith88/heart-disease-dataset` export, `target == 0` represents patients **with** heart disease (mean `exang` = `0.55` vs `0.14`, mean `oldpeak` = `1.59` vs `0.59`, mean `ca` = `1.15` vs `0.27`). `train_model.py` explicitly remaps `y = (target == 0).astype(int)` so the app outputs `P(High Risk)` accurately.

## Project Structure

```text
capstone-06-heart-disease/
├── model/
│   ├── heart.csv                # UCI Cleveland / Kaggle dataset (1,025 rows)
│   ├── requirements.txt         # Python ML dependencies
│   ├── train_model.py           # Preprocessing, training, parity check, export
│   ├── heart_model.joblib       # Trained sklearn Pipeline artifact
│   └── model_params.json        # Exported parameters for Next.js inference
├── src/
│   ├── app/api/predict/route.ts # POST /api/predict endpoint
│   ├── app/globals.css          # Neutral clinical styles
│   ├── app/layout.tsx           # Geist fonts & metadata
│   ├── app/page.tsx             # Server Component loading model metadata
│   ├── components/risk-screening-app.tsx
│   └── lib/                     # Schema validation & exact Logistic Regression runtime
└── package.json
```

## Run Locally

```bash
# 1. (Optional) Re-train the Logistic Regression model
pip install -r capstone-06-heart-disease/model/requirements.txt
python capstone-06-heart-disease/model/train_model.py

# 2. Run the Next.js app
cd capstone-06-heart-disease
npm install
npm run dev
```

Open http://localhost:3000 (or specify a custom port such as `npm run dev -- -p 3001` if Capstone 4 is already running on `3000`).

> **Disclaimer:** For educational and screening demonstration purposes only. Not intended for clinical diagnosis.
