# Advertising Sales Model — Polynomial Regression

Streamlit application that trains Polynomial Regression models (`degree 1–4`) on the classic ISLR Advertising dataset (`advertising.csv`) to predict product sales from **TV**, **Radio**, and **Newspaper** budgets and identify diminishing returns at higher spending levels.

## Overview

- **Dataset**: `advertising.csv` (`200` rows, `0` missing values)
  - Inputs (`$K` spend): `TV` (`0.7–296.4`), `Radio` (`0.0–49.6`), `Newspaper` (`0.3–114.0`)
  - Target: `Sales` (`1.6–27.0` thousand units)
- **Model Pipeline**: `PolynomialFeatures(include_bias=False)` → `StandardScaler()` → `LinearRegression()` (80/20 train/test split, `random_state=42`, plus 5-fold cross-validation)

## Model Comparison

| Degree | Features | Train R² | Test R² | 5-Fold CV R² | MAE (k) | RMSE (k) |
| - | - | - | - | - | - | - |
| 1 (Linear) | 3 | `0.8957` | `0.8994` | `0.8871` | `1.461` | `1.782` |
| **2 (Quadratic)** | **9** | **`0.9861`** | **`0.9869`** | **`0.9843`** | **`0.526`** | **`0.643`** |
| 3 (Cubic) | 19 | `0.9917` | `0.9907` | `0.9886` | `0.389` | `0.543` |
| 4 (Quartic) | 34 | `0.9948` | `0.9804` | `0.9901` | `0.544` | `0.786` |

## App Features

- **Budget Inputs & Scenario Presets**: Adjust `TV`, `Radio`, and `Newspaper` sliders (or load `Median`, `TV Heavy`, and `Balanced` presets) and switch between polynomial degrees `1–4`.
- **Marginal Return Diagnostics**: Calculates `ΔSales per +$1K` at your current budget and flags `Strong return`, `Diminishing`, or `Flat / overspend`.
- **Same-Budget Reallocation**: Searches feasible mixes within observed dataset bounds to suggest a higher-sales allocation for the exact same total spend, with one-click apply.
- **Four Analytical Tabs**:
  - **Diminishing Returns**: Response curve (`Polynomial` vs dashed `Linear` baseline), marginal return curve with diminishing-return threshold, and normalized cross-channel sensitivity.
  - **Budget Allocator**: Current vs suggested allocation bars plus a `TV × Radio` synergy contour heatmap showing the interaction effect.
  - **Model Comparison**: Bias–variance tradeoff (`Train R²`, `Test R²`, `5-Fold CV R²` across degrees `1–4`) and test-split `Actual vs. Predicted` scatter.
  - **Dataset & Terms**: Top standardized polynomial coefficients, summary statistics, and raw data preview.

## Files

- `app.py` — Streamlit web application
- `advertising.csv` — 200-row ISLR Advertising dataset
- `requirements.txt` — Python dependencies

## Run Locally

```bash
pip install -r capstone-05-advertising-poly/requirements.txt
streamlit run capstone-05-advertising-poly/app.py
```
