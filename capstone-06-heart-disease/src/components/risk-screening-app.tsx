"use client";

import * as React from "react";
import {
  CA_OPTIONS,
  CP_OPTIONS,
  DEFAULT_PATIENT,
  EXANG_OPTIONS,
  FBS_OPTIONS,
  NUMERIC_BOUNDS,
  RESTECG_OPTIONS,
  SAMPLE_CASES,
  SEX_OPTIONS,
  SLOPE_OPTIONS,
  THAL_OPTIONS,
  type PatientInput,
  type PredictionResponse,
} from "@/lib/schema";

function SegmentedField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: Array<{ value: number; label: string }>;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-[12.5px] font-medium text-slate-700">{label}</span>
      <div className="inline-flex w-full rounded-lg border border-slate-200 bg-slate-50 p-0.5">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex-1 rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors ${
                active
                  ? "bg-white font-medium text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  options: Array<{ value: number; label: string }>;
  onChange: (val: number) => void;
}) {
  return (
    <label htmlFor={id} className="block space-y-1.5">
      <span className="block text-[12.5px] font-medium text-slate-700">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function NumberField({
  id,
  fieldKey,
  value,
  onChange,
}: {
  id: string;
  fieldKey: keyof typeof NUMERIC_BOUNDS;
  value: number;
  onChange: (val: number) => void;
}) {
  const cfg = NUMERIC_BOUNDS[fieldKey];
  return (
    <label htmlFor={id} className="block space-y-1.5">
      <span className="flex items-baseline justify-between gap-2 text-[12.5px] font-medium text-slate-700">
        <span>{cfg.label}</span>
        <span className="text-[11px] font-normal text-slate-500">{cfg.unit}</span>
      </span>
      <input
        id={id}
        type="number"
        min={cfg.min}
        max={cfg.max}
        step={cfg.step}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 tabular-nums focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        required
      />
    </label>
  );
}

export function RiskScreeningApp({
  modelMeta,
}: {
  modelMeta: { uniqueRows: number; encodedFeatures: number };
}) {
  const [form, setForm] = React.useState<PatientInput>(DEFAULT_PATIENT);
  const [result, setResult] = React.useState<PredictionResponse | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activePreset, setActivePreset] = React.useState<string | null>(null);

  const update = <K extends keyof PatientInput>(key: K, value: PatientInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setActivePreset(null);
  };

  const applySample = (name: string, input: PatientInput) => {
    setForm(input);
    setActivePreset(name);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as PredictionResponse & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to run screening.");
        setResult(null);
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while reaching the prediction endpoint.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(DEFAULT_PATIENT);
    setResult(null);
    setError(null);
    setActivePreset(null);
  };

  const pct = result ? result.probability * 100 : 0;
  const isHigh = result?.label === "High Risk";
  const maxAbsFactor = result
    ? Math.max(...result.topFactors.map((f) => Math.abs(f.logOdds)), 0.1)
    : 1;

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Minimal flat header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">
              Cardiac Risk Screening
            </h1>
            <p className="text-[12.5px] text-slate-500">
              Logistic Regression intake tool trained on {modelMeta.uniqueRows} patient records
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11.5px] text-slate-500">Load sample:</span>
            {SAMPLE_CASES.map((sample) => (
              <button
                key={sample.name}
                type="button"
                onClick={() => applySample(sample.name, sample.input)}
                className={`rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  activePreset === sample.name
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {sample.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left 7 cols: Structured clinical intake form */}
        <form
          onSubmit={handleSubmit}
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7"
        >
          {/* Section 1: Demographics & Symptoms */}
          <section className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Demographics &amp; Chest Pain
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberField
                id="age"
                fieldKey="age"
                value={form.age}
                onChange={(v) => update("age", v)}
              />
              <SegmentedField
                label="Sex"
                value={form.sex}
                options={SEX_OPTIONS}
                onChange={(v) => update("sex", v)}
              />
              <SelectField
                id="cp"
                label="Chest pain type"
                value={form.cp}
                options={CP_OPTIONS}
                onChange={(v) => update("cp", v)}
              />
            </div>
          </section>

          {/* Section 2: Vitals & Labs */}
          <section className="mt-6 space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Vitals &amp; Lab Values
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberField
                id="trestbps"
                fieldKey="trestbps"
                value={form.trestbps}
                onChange={(v) => update("trestbps", v)}
              />
              <NumberField
                id="chol"
                fieldKey="chol"
                value={form.chol}
                onChange={(v) => update("chol", v)}
              />
              <SegmentedField
                label="Fasting blood sugar"
                value={form.fbs}
                options={FBS_OPTIONS}
                onChange={(v) => update("fbs", v)}
              />
            </div>
          </section>

          {/* Section 3: ECG & Exercise Test */}
          <section className="mt-6 space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Resting ECG &amp; Exercise Stress Test
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                id="restecg"
                label="Resting ECG result"
                value={form.restecg}
                options={RESTECG_OPTIONS}
                onChange={(v) => update("restecg", v)}
              />
              <NumberField
                id="thalach"
                fieldKey="thalach"
                value={form.thalach}
                onChange={(v) => update("thalach", v)}
              />
              <SegmentedField
                label="Exercise-induced angina"
                value={form.exang}
                options={EXANG_OPTIONS}
                onChange={(v) => update("exang", v)}
              />
              <NumberField
                id="oldpeak"
                fieldKey="oldpeak"
                value={form.oldpeak}
                onChange={(v) => update("oldpeak", v)}
              />
            </div>
          </section>

          {/* Section 4: Fluoroscopy & Thalassemia */}
          <section className="mt-6 space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Coronary Imaging &amp; Thalassemia
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectField
                id="slope"
                label="Peak exercise ST slope"
                value={form.slope}
                options={SLOPE_OPTIONS}
                onChange={(v) => update("slope", v)}
              />
              <SelectField
                id="ca"
                label="Major vessels colored"
                value={form.ca}
                options={CA_OPTIONS}
                onChange={(v) => update("ca", v)}
              />
              <SelectField
                id="thal"
                label="Thalassemia status"
                value={form.thal}
                options={THAL_OPTIONS}
                onChange={(v) => update("thal", v)}
              />
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-800"
            >
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={handleReset}
              className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Reset form
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-slate-900 px-5 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Evaluating…" : "Run screening"}
            </button>
          </div>
        </form>

        {/* Right 5 cols: Sticky result panel */}
        <aside className="min-w-0 lg:col-span-5">
          <div className="sticky top-6 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-[13.5px] font-semibold text-slate-900">
                  Screening Result
                </h2>
              </div>

              {!result ? (
                <div className="py-10 text-left">
                  <p className="text-[15px] font-medium text-slate-800">
                    Awaiting submission
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                    Enter patient vitals, lab values, and stress test observations on the left,
                    or pick a sample case above, then click <strong className="font-medium text-slate-700">Run screening</strong>.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-5">
                  {/* Primary verdict */}
                  <div
                    className={`rounded-lg border p-4 ${
                      isHigh
                        ? "border-red-200 bg-red-50/70"
                        : "border-green-200 bg-green-50/70"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-[24px] font-semibold tracking-tight ${
                          isHigh ? "text-red-800" : "text-green-800"
                        }`}
                      >
                        {result.label}
                      </span>
                      <span
                        className={`font-mono text-[22px] font-semibold tabular-nums ${
                          isHigh ? "text-red-800" : "text-green-800"
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-[12.5px] ${
                        isHigh ? "text-red-700" : "text-green-700"
                      }`}
                    >
                      Estimated probability of heart disease (decision threshold{" "}
                      {(result.threshold * 100).toFixed(0)}%)
                    </p>
                  </div>

                  {/* Flat probability meter with 50% threshold marker */}
                  <div className="space-y-1.5">
                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isHigh ? "bg-red-600" : "bg-green-600"
                        }`}
                        style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
                      />
                      <span
                        className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-slate-700/70"
                        title="50% decision threshold"
                      />
                    </div>
                    <div className="flex justify-between font-mono text-[10.5px] text-slate-500 tabular-nums">
                      <span>0%</span>
                      <span>50% threshold</span>
                      <span>100%</span>
                    </div>
                  </div>

                  {/* Contributing factors (exact log-odds) */}
                  <div className="space-y-2.5 border-t border-slate-100 pt-4">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-[12.5px] font-semibold text-slate-900">
                        Top contributing factors
                      </h3>
                      <span className="text-[11px] text-slate-500">log-odds impact</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {result.topFactors.map((factor) => {
                        const increases = factor.logOdds > 0;
                        const widthPct = Math.max(
                          6,
                          (Math.abs(factor.logOdds) / maxAbsFactor) * 100
                        );
                        return (
                          <div key={factor.feature} className="py-2">
                            <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                              <span className="text-slate-800">
                                <span className="font-medium">{factor.label}</span>
                                <span className="ml-1.5 text-slate-500">
                                  ({factor.valueText})
                                </span>
                              </span>
                              <span
                                className={`shrink-0 font-mono text-[12px] font-medium tabular-nums ${
                                  increases ? "text-red-700" : "text-green-700"
                                }`}
                              >
                                {increases ? "+" : ""}
                                {factor.logOdds.toFixed(2)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  increases ? "bg-red-500/80" : "bg-green-600/80"
                                }`}
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Grounded clinical note & model provenance */}
            <div className="border-t border-slate-200 px-1 pt-3 text-[11.5px] leading-relaxed text-slate-500 space-y-1">
              <p>
                Educational screening demonstration only. Predictions do not replace clinical
                judgment or diagnostic testing.
              </p>
              <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                Logistic Regression, {modelMeta.uniqueRows} unique records,{" "}
                {modelMeta.encodedFeatures} encoded features
              </p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
