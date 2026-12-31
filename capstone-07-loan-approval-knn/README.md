# Capstone 07 — Loan Approval Prediction (KNN)

Full-stack loan approval prediction application using a K-Nearest Neighbors (`KNeighborsClassifier`) model trained on the Kaggle Loan Prediction dataset, served via a FastAPI REST API, and consumed by a Next.js + Tailwind CSS frontend.

## Model Pipeline & Results (`model/train_model.py`)

- **Dataset**: `model/train.csv` (614 rows, 13 columns)
- **Preprocessing**:
  - Dropped `Loan_ID`
  - Imputed missing numerical values (`ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`, `Credit_History`) with **median**
  - Imputed missing categorical values (`Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `Property_Area`) with **mode**
  - Label-encoded categorical features and `Loan_Status` (`N -> 0`, `Y -> 1`)
  - Split 80% training (`491` rows) / 20% testing (`123` rows) with stratification (`random_state=42`)
  - Standardized features with `StandardScaler`
- **Model Comparison**:
  - **Default KNN (`n_neighbors=5`)**: Test Accuracy = `0.8455` (`84.55%`), Confusion Matrix = `[[22, 16], [3, 82]]`
  - **Tuned KNN (`n_neighbors=16` via 5-fold `GridSearchCV`, CV = `0.7963`)**: Test Accuracy = `0.8537` (`85.37%`), Confusion Matrix = `[[21, 17], [1, 84]]`

### Visualizations

- `model/confusion_matrices.png` — Side-by-side confusion matrices for Default (`k=5`) and Tuned (`k=16`) KNN models
- `model/k_tuning_curve.png` — Test accuracy across `k` values (`1` to `21`)

## Running Locally

### 1. Train the Model (optional, pre-trained artifacts included)

```bash
pip install -r requirements.txt
python model/train_model.py
```

### 2. Start the FastAPI Backend

```bash
uvicorn backend.main:app --reload --port 8000
```

API endpoints:
- `GET /health` — Health check
- `GET /metrics` — Model accuracy, `k` experiment, and confusion matrices
- `POST /predict` — Predicts `Approved` or `Rejected` with class probabilities

### 3. Start the Next.js Frontend

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
