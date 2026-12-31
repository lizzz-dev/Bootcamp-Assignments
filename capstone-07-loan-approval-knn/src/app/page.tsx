"use client";

import { FormEvent, useEffect, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface LoanFormState {
  Gender: "Male" | "Female";
  Married: "Yes" | "No";
  Dependents: "0" | "1" | "2" | "3+";
  Education: "Graduate" | "Not Graduate";
  Self_Employed: "Yes" | "No";
  ApplicantIncome: number;
  CoapplicantIncome: number;
  LoanAmount: number;
  Loan_Amount_Term: number;
  Credit_History: number;
  Property_Area: "Urban" | "Semiurban" | "Rural";
  model_type: "tuned" | "default";
}

interface PredictionResponse {
  prediction: "Approved" | "Rejected";
  loan_status: "Y" | "N";
  approval_probability: number;
  rejection_probability: number;
  n_neighbors: number;
  model_used: "tuned" | "default";
}

interface ModelMetrics {
  dataset: {
    total_rows: number;
    train_rows: number;
    test_rows: number;
  };
  default_knn: {
    n_neighbors: number;
    accuracy: number;
    confusion_matrix: number[][];
  };
  tuned_knn: {
    n_neighbors: number;
    cv_accuracy: number;
    accuracy: number;
    confusion_matrix: number[][];
  };
}

const APPROVED_PRESET: LoanFormState = {
  Gender: "Male",
  Married: "Yes",
  Dependents: "1",
  Education: "Graduate",
  Self_Employed: "No",
  ApplicantIncome: 5849,
  CoapplicantIncome: 1500,
  LoanAmount: 128,
  Loan_Amount_Term: 360,
  Credit_History: 1,
  Property_Area: "Semiurban",
  model_type: "tuned",
};

const REJECTED_PRESET: LoanFormState = {
  Gender: "Male",
  Married: "No",
  Dependents: "0",
  Education: "Not Graduate",
  Self_Employed: "Yes",
  ApplicantIncome: 2200,
  CoapplicantIncome: 0,
  LoanAmount: 190,
  Loan_Amount_Term: 360,
  Credit_History: 0,
  Property_Area: "Rural",
  model_type: "tuned",
};

export default function HomePage() {
  const [form, setForm] = useState<LoanFormState>(APPROVED_PRESET);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/metrics`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setMetrics(data);
      })
      .catch(() => {
        // Backend may not be started yet on initial render
      });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(
          detail?.detail || `Request failed with status ${response.status}`
        );
      }

      const data: PredictionResponse = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message}. Ensure the FastAPI server is running on ${API_BASE_URL}.`
          : "Unable to reach the prediction API."
      );
    } finally {
      setLoading(false);
    }
  }

  const activeMetrics =
    form.model_type === "tuned" ? metrics?.tuned_knn : metrics?.default_knn;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="border-b border-neutral-200 pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
              Loan Approval Prediction
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Evaluate applicant eligibility using a standardized K-Nearest
              Neighbors classifier served by FastAPI.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setForm(APPROVED_PRESET)}
              className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Load Strong Profile
            </button>
            <button
              type="button"
              onClick={() => setForm(REJECTED_PRESET)}
              className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Load High-Risk Profile
            </button>
          </div>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-lg border border-neutral-200 bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <h2 className="text-base font-medium text-neutral-900">
                Applicant Details
              </h2>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="model_type"
                  className="text-xs font-medium text-neutral-600"
                >
                  Model
                </label>
                <select
                  id="model_type"
                  value={form.model_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      model_type: e.target.value as "tuned" | "default",
                    })
                  }
                  className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="tuned">
                    Tuned KNN (k={metrics?.tuned_knn.n_neighbors ?? 16})
                  </option>
                  <option value="default">Default KNN (k=5)</option>
                </select>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="Gender"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Gender
                </label>
                <select
                  id="Gender"
                  value={form.Gender}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Gender: e.target.value as LoanFormState["Gender"],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="Married"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Married
                </label>
                <select
                  id="Married"
                  value={form.Married}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Married: e.target.value as LoanFormState["Married"],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="Dependents"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Dependents
                </label>
                <select
                  id="Dependents"
                  value={form.Dependents}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Dependents: e.target.value as LoanFormState["Dependents"],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3+">3+</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="Education"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Education
                </label>
                <select
                  id="Education"
                  value={form.Education}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Education: e.target.value as LoanFormState["Education"],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="Graduate">Graduate</option>
                  <option value="Not Graduate">Not Graduate</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="Self_Employed"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Self Employed
                </label>
                <select
                  id="Self_Employed"
                  value={form.Self_Employed}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Self_Employed: e.target
                        .value as LoanFormState["Self_Employed"],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="Property_Area"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Property Area
                </label>
                <select
                  id="Property_Area"
                  value={form.Property_Area}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Property_Area: e.target
                        .value as LoanFormState["Property_Area"],
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value="Urban">Urban</option>
                  <option value="Semiurban">Semiurban</option>
                  <option value="Rural">Rural</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ApplicantIncome"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Applicant Income (Monthly)
                </label>
                <input
                  id="ApplicantIncome"
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={form.ApplicantIncome}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ApplicantIncome: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm tabular-nums text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="CoapplicantIncome"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Coapplicant Income (Monthly)
                </label>
                <input
                  id="CoapplicantIncome"
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={form.CoapplicantIncome}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      CoapplicantIncome: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm tabular-nums text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="LoanAmount"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Loan Amount (in thousands)
                </label>
                <input
                  id="LoanAmount"
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={form.LoanAmount}
                  onChange={(e) =>
                    setForm({ ...form, LoanAmount: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm tabular-nums text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="Loan_Amount_Term"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Loan Term (Months)
                </label>
                <input
                  id="Loan_Amount_Term"
                  type="number"
                  min={12}
                  step={12}
                  required
                  value={form.Loan_Amount_Term}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      Loan_Amount_Term: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm tabular-nums text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="Credit_History"
                  className="block text-xs font-medium text-neutral-700"
                >
                  Credit History
                </label>
                <select
                  id="Credit_History"
                  value={form.Credit_History}
                  onChange={(e) =>
                    setForm({ ...form, Credit_History: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                >
                  <option value={1}>1.0 — Meets Credit Guidelines</option>
                  <option value={0}>0.0 — Does Not Meet Guidelines</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end border-t border-neutral-200 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Evaluating..." : "Predict Loan Status"}
              </button>
            </div>
          </form>
        </section>

        <aside className="min-w-0 space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <h2 className="border-b border-neutral-200 pb-3 text-base font-medium text-neutral-900">
              Prediction Result
            </h2>

            {error && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </div>
            )}

            {!result && !error && (
              <p className="mt-4 text-sm text-neutral-600">
                Submit the applicant form to get a real-time loan approval
                decision from the KNN classifier.
              </p>
            )}

            {result && (
              <div className="mt-4 space-y-4">
                <div
                  className={`rounded-md border p-4 ${
                    result.prediction === "Approved"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-900"
                  }`}
                >
                  <div className="text-xs font-medium uppercase tracking-wide opacity-80">
                    Decision
                  </div>
                  <div className="mt-1 text-2xl font-semibold">
                    {result.prediction}
                  </div>
                  <div className="mt-1 text-xs opacity-80">
                    Loan_Status ={" "}
                    <span className="font-mono">{result.loan_status}</span>{" "}
                    using {result.model_used} KNN (k={result.n_neighbors})
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-4 border-t border-neutral-200 pt-4 text-sm">
                  <div>
                    <dt className="text-xs text-neutral-500">
                      Approval Probability
                    </dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-neutral-900">
                      {(result.approval_probability * 100).toFixed(1)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-neutral-500">
                      Rejection Probability
                    </dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-neutral-900">
                      {(result.rejection_probability * 100).toFixed(1)}%
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {metrics && activeMetrics && (
            <div className="rounded-lg border border-neutral-200 bg-white p-6">
              <h2 className="border-b border-neutral-200 pb-3 text-base font-medium text-neutral-900">
                Model Evaluation ({form.model_type === "tuned" ? "Tuned" : "Default"} KNN)
              </h2>

              <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-neutral-500">Neighbors (k)</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-neutral-900">
                    {activeMetrics.n_neighbors}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Test Accuracy</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-neutral-900">
                    {(activeMetrics.accuracy * 100).toFixed(2)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Test Samples</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-neutral-900">
                    {metrics.dataset.test_rows}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-neutral-200 pt-4">
                <div className="text-xs font-medium text-neutral-700">
                  Confusion Matrix (Actual vs Predicted)
                </div>
                <table className="mt-2 w-full border-collapse text-center text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-500">
                      <th className="py-1.5 text-left font-medium">Actual \ Pred</th>
                      <th className="py-1.5 font-medium">Rejected (N)</th>
                      <th className="py-1.5 font-medium">Approved (Y)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-neutral-100">
                      <td className="py-2 text-left font-medium text-neutral-700">
                        Rejected (N)
                      </td>
                      <td className="py-2 font-semibold text-neutral-900">
                        {activeMetrics.confusion_matrix[0][0]}
                      </td>
                      <td className="py-2 text-neutral-600">
                        {activeMetrics.confusion_matrix[0][1]}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 text-left font-medium text-neutral-700">
                        Approved (Y)
                      </td>
                      <td className="py-2 text-neutral-600">
                        {activeMetrics.confusion_matrix[1][0]}
                      </td>
                      <td className="py-2 font-semibold text-neutral-900">
                        {activeMetrics.confusion_matrix[1][1]}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
