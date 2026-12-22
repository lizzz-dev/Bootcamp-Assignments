# House Price Predictor — Multiple Linear Regression

Streamlit application that trains a Multiple Linear Regression (MLR) model on King County, WA housing records (`housing.csv`) to estimate residential property prices from structural and location features.

## Overview

- **Dataset**: `housing.csv` (4,600 raw rows, 18 columns; 4,503 rows after cleaning)
- **Cleaning**:
  - Removed 49 rows with `price <= 0`
  - Removed 2 rows with `0` bedrooms or bathrooms
  - Removed 46 rows above the 99th percentile (`$2,016,440`), including extreme data-entry outliers (`$12.90M` and `$26.59M`)
- **Features**:
  - Numeric (11, standardized): `bedrooms`, `bathrooms`, `sqft_living`, `sqft_lot`, `floors`, `waterfront`, `view`, `condition`, `sqft_basement`, `yr_built`, `is_renovated` (derived from `yr_renovated > 0`)
  - Categorical (one-hot encoded): `statezip` (filtered dynamically by selected `city`)
  - Omitted `sqft_above` to avoid exact multicollinearity (`sqft_living == sqft_above + sqft_basement`)
- **Model**: `sklearn.linear_model.LinearRegression` inside a `Pipeline` + `ColumnTransformer` (80/20 split, `random_state=42`: 3,602 train, 901 test, 87 encoded features)
- **Test Metrics**:
  - R²: `0.7683`
  - Adjusted R²: `0.7435`
  - MAE: `$89,444`
  - RMSE: `$135,394`

## App Features

- Top KPI strip showing `Estimated Price` (vs. city median), `Price per sqft`, `Estimated Range (+/- MAE)`, and `Model Fit (R²)`
- Grouped property input panel (`Location`, `Size and Layout`, `Condition and Features`) with city-filtered ZIP codes, `segmented_control` ratings (`Condition`, `View Rating`), and toggles (`Waterfront`, `Renovated`)
- Four visualization tabs:
  - **Valuation Overview**: Two-panel chart showing the selected city's sale price distribution with your estimate and `+/- MAE` band alongside test-split `Actual vs. Predicted`
  - **Feature Impact**: Standardized numeric coefficients (`$` per 1 SD change) with direct bar labels
  - **Residuals**: Residuals vs. Predicted and residual distribution histogram
  - **City Medians**: Median sale prices for cities with 25+ sales, highlighting the selected city
- Bottom tabs for **Comparable Sales** (closest 5 historical sales in the selected city), **Dataset and EDA** (cleaning counts, preview table, summary statistics), **Test Predictions (901)**, and **Model Summary** (metrics and standardized coefficient table)

## Files

- `app.py` — Streamlit application
- `housing.csv` — Input dataset
- `requirements.txt` — Python dependencies

## Run Locally

```bash
pip install -r requirements.txt
streamlit run app.py
```
