"""
FastAPI backend serving the trained KNN Loan Approval model.
Run with: uvicorn backend.main:app --reload --port 8000
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT_DIR / "model"
ARTIFACT_PATH = MODEL_DIR / "knn_artifacts.joblib"
METRICS_PATH = MODEL_DIR / "model_metrics.json"

artifacts = joblib.load(ARTIFACT_PATH)
metrics_data = json.loads(METRICS_PATH.read_text(encoding="utf-8"))

app = FastAPI(
    title="Loan Approval KNN API",
    description="REST API for predicting loan approval using a trained K-Nearest Neighbors classifier.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoanApplicationRequest(BaseModel):
    Gender: Literal["Male", "Female"] = "Male"
    Married: Literal["Yes", "No"] = "Yes"
    Dependents: Literal["0", "1", "2", "3+"] = "0"
    Education: Literal["Graduate", "Not Graduate"] = "Graduate"
    Self_Employed: Literal["Yes", "No"] = "No"
    ApplicantIncome: float = Field(..., ge=0, description="Applicant monthly income")
    CoapplicantIncome: float = Field(..., ge=0, description="Coapplicant monthly income")
    LoanAmount: float = Field(..., gt=0, description="Loan amount in thousands")
    Loan_Amount_Term: float = Field(..., gt=0, description="Term of loan in months")
    Credit_History: float = Field(..., ge=0, le=1, description="Credit history meets guidelines (1.0 or 0.0)")
    Property_Area: Literal["Urban", "Semiurban", "Rural"] = "Urban"
    model_type: Literal["tuned", "default"] = "tuned"


class LoanPredictionResponse(BaseModel):
    prediction: Literal["Approved", "Rejected"]
    loan_status: Literal["Y", "N"]
    approval_probability: float
    rejection_probability: float
    n_neighbors: int
    model_used: Literal["tuned", "default"]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model": "KNeighborsClassifier"}


@app.get("/metrics")
def get_metrics() -> dict:
    return metrics_data


@app.post("/predict", response_model=LoanPredictionResponse)
def predict(payload: LoanApplicationRequest) -> LoanPredictionResponse:
    try:
        encoders = artifacts["encoders"]
        scaler = artifacts["scaler"]
        feature_order = artifacts["feature_order"]

        row = {
            "Gender": encoders["Gender"].transform([payload.Gender])[0],
            "Married": encoders["Married"].transform([payload.Married])[0],
            "Dependents": encoders["Dependents"].transform([payload.Dependents])[0],
            "Education": encoders["Education"].transform([payload.Education])[0],
            "Self_Employed": encoders["Self_Employed"].transform([payload.Self_Employed])[0],
            "ApplicantIncome": float(payload.ApplicantIncome),
            "CoapplicantIncome": float(payload.CoapplicantIncome),
            "LoanAmount": float(payload.LoanAmount),
            "Loan_Amount_Term": float(payload.Loan_Amount_Term),
            "Credit_History": float(payload.Credit_History),
            "Property_Area": encoders["Property_Area"].transform([payload.Property_Area])[0],
        }

        df_input = pd.DataFrame([row])[feature_order]
        scaled_input = scaler.transform(df_input)

        model = (
            artifacts["tuned_model"]
            if payload.model_type == "tuned"
            else artifacts["default_model"]
        )
        pred_idx = int(model.predict(scaled_input)[0])
        proba = model.predict_proba(scaled_input)[0]

        status_encoder = encoders["Loan_Status"]
        loan_status = str(status_encoder.inverse_transform([pred_idx])[0])
        approved_idx = int(status_encoder.transform(["Y"])[0])
        rejected_idx = int(status_encoder.transform(["N"])[0])

        return LoanPredictionResponse(
            prediction="Approved" if loan_status == "Y" else "Rejected",
            loan_status="Y" if loan_status == "Y" else "N",
            approval_probability=round(float(proba[approved_idx]), 4),
            rejection_probability=round(float(proba[rejected_idx]), 4),
            n_neighbors=int(model.n_neighbors),
            model_used=payload.model_type,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
