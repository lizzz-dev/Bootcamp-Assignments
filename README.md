# Bootcamp Assignments

A growing collection of data science and machine learning capstone projects built with Python, scikit-learn, and Streamlit.

## Projects

| # | Project | Topic | Stack | Key Result | Folder |
| - | ------- | ----- | ----- | ---------- | ------ |
| 02 | Study Hours vs. Marks | Simple Linear Regression | Python, Streamlit, scikit-learn, pandas, Matplotlib | R² = `0.9678`, MAE = `3.92`, RMSE = `4.35` (`9.25` hrs → `92.39`) | [capstone-02-study-hours-lr](./capstone-02-study-hours-lr/) |
| 03 | House Price Predictor | Multiple Linear Regression | Python, Streamlit, scikit-learn, pandas, Matplotlib | R² = `0.7683`, Adj. R² = `0.7435`, MAE = `$89,444`, RMSE = `$135,394` | [capstone-03-house-price-mlr](./capstone-03-house-price-mlr/) |
| 04 | E-Commerce Sales Dashboard | Live Google Sheets Admin UI | Next.js, TypeScript, Tailwind CSS, Recharts, `googleapis` | 5-Second Rule KPIs, two-way Sheets API v4 sync, 24-row seed | [capstone-04-ecommerce-dashboard](./capstone-04-ecommerce-dashboard/) |
| 05 | Advertising Sales Model | Polynomial Regression | Python, Streamlit, scikit-learn, pandas, Matplotlib | Deg 2 Test R² = `0.9869` vs Linear `0.8994` (`-64%` RMSE) | [capstone-05-advertising-poly](./capstone-05-advertising-poly/) |
| 06 | Cardiac Risk Screening | Full-Stack Logistic Regression | Next.js, TypeScript, Tailwind CSS, scikit-learn | Verified `target` mapping, `0.00e+00` sklearn parity, log-odds breakdown | [capstone-06-heart-disease](./capstone-06-heart-disease/) |
| 07 | Loan Approval Prediction | K-Nearest Neighbors (KNN) | Next.js, TypeScript, Tailwind CSS, FastAPI, scikit-learn | Tuned `k=16` Test Acc = `0.8537` vs Default `0.8455`, Confusion Matrix plots | [capstone-07-loan-approval-knn](./capstone-07-loan-approval-knn/) |
| 08 | Daily Brew Assistant | System Prompt vs User Prompt Chatbot | Next.js, TypeScript, Tailwind CSS | Barista persona, menu/hours, off-topic guardrails, live prompt inspector | [capstone-08-coffee-shop-chatbot](./capstone-08-coffee-shop-chatbot/) |

## Repository Structure

```text
Bootcamp-Assignments/
├── .gitignore
├── LICENSE
├── README.md
├── capstone-02-study-hours-lr/
│   ├── app.py
│   ├── score.csv
│   ├── requirements.txt
│   └── README.md
├── capstone-03-house-price-mlr/
│   ├── app.py
│   ├── housing.csv
│   ├── requirements.txt
│   └── README.md
├── capstone-04-ecommerce-dashboard/
│   ├── data/orders-seed.csv
│   ├── src/
│   ├── package.json
│   └── README.md
├── capstone-05-advertising-poly/
│   ├── app.py
│   ├── advertising.csv
│   ├── requirements.txt
│   └── README.md
└── capstone-06-heart-disease/
    ├── model/
    ├── src/
    ├── package.json
    └── README.md
└── capstone-07-loan-approval-knn/
    ├── backend/
    ├── model/
    ├── src/
    ├── package.json
    ├── requirements.txt
    └── README.md
└── capstone-08-coffee-shop-chatbot/
    ├── src/
    ├── package.json
    └── README.md
```

Each new capstone is added in its own self-contained folder with its dataset, `requirements.txt`, `README.md`, and runnable app.

## Running a Project Locally

```bash
git clone https://github.com/lizzz-dev/Bootcamp-Assignments.git
cd Bootcamp-Assignments

python -m venv .venv
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r capstone-02-study-hours-lr/requirements.txt
streamlit run capstone-02-study-hours-lr/app.py
```

## Author

- GitHub: [@lizzz-dev](https://github.com/lizzz-dev)

## License

This repository is licensed under the [MIT License](./LICENSE).
