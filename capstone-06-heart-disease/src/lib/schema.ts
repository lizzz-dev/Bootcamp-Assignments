export interface PatientInput {
  age: number;
  sex: number; // 0 = Female, 1 = Male
  cp: number; // 0 = Typical angina, 1 = Atypical, 2 = Non-anginal, 3 = Asymptomatic
  trestbps: number; // Resting BP (mm Hg)
  chol: number; // Serum cholesterol (mg/dL)
  fbs: number; // Fasting blood sugar > 120 mg/dL (0 = No, 1 = Yes)
  restecg: number; // 0 = Normal, 1 = ST-T abnormality, 2 = LV hypertrophy
  thalach: number; // Max heart rate achieved (bpm)
  exang: number; // Exercise-induced angina (0 = No, 1 = Yes)
  oldpeak: number; // ST depression induced by exercise
  slope: number; // 0 = Upsloping, 1 = Flat, 2 = Downsloping (per Kaggle encoding)
  ca: number; // Major vessels colored by fluoroscopy (0–3)
  thal: number; // 1 = Fixed defect, 2 = Normal, 3 = Reversible defect
}

export interface FeatureContribution {
  feature: string;
  label: string;
  valueText: string;
  logOdds: number; // positive increases P(High Risk), negative lowers P(High Risk)
}

export interface PredictionResponse {
  label: "High Risk" | "Low Risk";
  probability: number; // 0..1 probability of High Risk
  threshold: number;
  logOdds: number;
  topFactors: FeatureContribution[];
  modelInfo: {
    modelType: string;
    uniqueRows: number;
    encodedFeatures: number;
    dataset: string;
  };
}

export const DEFAULT_PATIENT: PatientInput = {
  age: 54,
  sex: 1,
  cp: 1,
  trestbps: 128,
  chol: 224,
  fbs: 0,
  restecg: 1,
  thalach: 152,
  exang: 0,
  oldpeak: 0.6,
  slope: 2,
  ca: 0,
  thal: 2,
};

export const SAMPLE_CASES: Array<{ name: string; input: PatientInput }> = [
  {
    name: "Low-Risk",
    input: {
      age: 41,
      sex: 0,
      cp: 2,
      trestbps: 112,
      chol: 188,
      fbs: 0,
      restecg: 1,
      thalach: 176,
      exang: 0,
      oldpeak: 0.0,
      slope: 2,
      ca: 0,
      thal: 2,
    },
  },
  {
    name: "Borderline",
    input: {
      age: 58,
      sex: 1,
      cp: 0,
      trestbps: 136,
      chol: 238,
      fbs: 0,
      restecg: 0,
      thalach: 146,
      exang: 0,
      oldpeak: 1.2,
      slope: 1,
      ca: 0,
      thal: 2,
    },
  },
  {
    name: "High-Risk",
    input: {
      age: 63,
      sex: 1,
      cp: 0,
      trestbps: 152,
      chol: 274,
      fbs: 1,
      restecg: 0,
      thalach: 122,
      exang: 1,
      oldpeak: 2.6,
      slope: 1,
      ca: 2,
      thal: 3,
    },
  },
];

export const SEX_OPTIONS = [
  { value: 0, label: "Female" },
  { value: 1, label: "Male" },
];

export const CP_OPTIONS = [
  { value: 0, label: "Typical angina" },
  { value: 1, label: "Atypical angina" },
  { value: 2, label: "Non-anginal pain" },
  { value: 3, label: "Asymptomatic" },
];

export const FBS_OPTIONS = [
  { value: 0, label: "≤ 120 mg/dL" },
  { value: 1, label: "> 120 mg/dL" },
];

export const RESTECG_OPTIONS = [
  { value: 0, label: "ST-T wave abnormality" },
  { value: 1, label: "Normal" },
  { value: 2, label: "LV hypertrophy" },
];

export const EXANG_OPTIONS = [
  { value: 0, label: "No" },
  { value: 1, label: "Yes" },
];

export const SLOPE_OPTIONS = [
  { value: 0, label: "Downsloping" },
  { value: 1, label: "Flat" },
  { value: 2, label: "Upsloping" },
];

export const CA_OPTIONS = [
  { value: 0, label: "0 vessels" },
  { value: 1, label: "1 vessel" },
  { value: 2, label: "2 vessels" },
  { value: 3, label: "3 vessels" },
];

export const THAL_OPTIONS = [
  { value: 1, label: "Fixed defect" },
  { value: 2, label: "Normal" },
  { value: 3, label: "Reversible defect" },
];

export const NUMERIC_BOUNDS: Record<
  "age" | "trestbps" | "chol" | "thalach" | "oldpeak",
  { min: number; max: number; step: number; unit: string; label: string }
> = {
  age: { min: 18, max: 100, step: 1, unit: "yrs", label: "Age" },
  trestbps: { min: 80, max: 240, step: 1, unit: "mm Hg", label: "Resting blood pressure" },
  chol: { min: 100, max: 600, step: 1, unit: "mg/dL", label: "Serum cholesterol" },
  thalach: { min: 60, max: 220, step: 1, unit: "bpm", label: "Max heart rate" },
  oldpeak: { min: 0, max: 7, step: 0.1, unit: "mm", label: "ST depression (oldpeak)" },
};

export function validatePatientInput(raw: unknown): { ok: true; data: PatientInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const obj = raw as Record<string, unknown>;
  const num = (key: string): number => Number(obj[key]);

  const numericKeys = ["age", "trestbps", "chol", "thalach", "oldpeak"] as const;
  for (const key of numericKeys) {
    const val = num(key);
    const { min, max, label } = NUMERIC_BOUNDS[key];
    if (!Number.isFinite(val) || val < min || val > max) {
      return { ok: false, error: `${label} must be between ${min} and ${max}.` };
    }
  }

  const allowedSets: Array<[keyof PatientInput, number[], string]> = [
    ["sex", [0, 1], "Sex"],
    ["cp", [0, 1, 2, 3], "Chest pain type"],
    ["fbs", [0, 1], "Fasting blood sugar"],
    ["restecg", [0, 1, 2], "Resting ECG"],
    ["exang", [0, 1], "Exercise-induced angina"],
    ["slope", [0, 1, 2], "ST slope"],
    ["ca", [0, 1, 2, 3], "Major vessels (ca)"],
    ["thal", [1, 2, 3], "Thalassemia"],
  ];

  for (const [key, allowed, label] of allowedSets) {
    const val = num(key);
    if (!Number.isInteger(val) || !allowed.includes(val)) {
      return { ok: false, error: `${label} has an invalid selection.` };
    }
  }

  return {
    ok: true,
    data: {
      age: num("age"),
      sex: num("sex"),
      cp: num("cp"),
      trestbps: num("trestbps"),
      chol: num("chol"),
      fbs: num("fbs"),
      restecg: num("restecg"),
      thalach: num("thalach"),
      exang: num("exang"),
      oldpeak: num("oldpeak"),
      slope: num("slope"),
      ca: num("ca"),
      thal: num("thal"),
    },
  };
}
