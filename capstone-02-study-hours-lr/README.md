# Study Hours vs. Marks — Simple Linear Regression

Streamlit application that trains a Simple Linear Regression model on `score.csv` to predict student exam scores from daily study hours.

## Overview

- **Dataset**: `score.csv` (25 rows, 2 columns: `Hours`, `Scores`, Pearson `r = 0.9762`)
- **Model**: `sklearn.linear_model.LinearRegression` with an 80/20 train-test split (`random_state=42`)
- **Test Metrics**: R² `0.9678`, MAE `3.92`, RMSE `4.35`
- **Fitted Equation**: `Scores = 9.6821 * Hours + 2.8269` (`92.39` predicted score at `9.25` hours)
- **Controls & Views**:
  - Synchronized numeric input and slider defaulted to `9.25` hours
  - Visualization tabs: Regression Fit, Residuals and Fit Check (`Actual vs. Predicted` and `Residuals vs. Predicted`), and Distributions
  - Exploratory Data Analysis (shape, hours range, correlation, preview table with full-dataset toggle, summary statistics) and 5-sample test set predictions

## Files

- `app.py` — Streamlit application
- `score.csv` — Input dataset
- `requirements.txt` — Python dependencies

## Run Locally

```bash
pip install -r requirements.txt
streamlit run app.py
```

## Deploy on Streamlit Community Cloud

Set the main file path to `capstone-02-study-hours-lr/app.py`.
