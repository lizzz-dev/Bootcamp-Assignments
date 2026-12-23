import fs from "node:fs";
import path from "node:path";
import {
  CA_OPTIONS,
  CP_OPTIONS,
  EXANG_OPTIONS,
  FBS_OPTIONS,
  RESTECG_OPTIONS,
  SEX_OPTIONS,
  SLOPE_OPTIONS,
  THAL_OPTIONS,
  type FeatureContribution,
  type PatientInput,
  type PredictionResponse,
} from "./schema";

interface ModelParams {
  model_type: string;
  dataset: string;
  raw_rows: number;
  unique_rows: number;
  threshold: number;
  numeric_features: Array<"age" | "trestbps" | "chol" | "thalach" | "oldpeak">;
  categorical_features: Array<"sex" | "cp" | "fbs" | "restecg" | "exang" | "slope" | "ca" | "thal">;
  numeric_imputer_medians: Record<string, number>;
  numeric_scaler_means: Record<string, number>;
  numeric_scaler_scales: Record<string, number>;
  categorical_imputer_modes: Record<string, number>;
  categorical_categories: Record<string, number[]>;
  feature_names: string[];
  coefficients: number[];
  intercept: number;
}

let cachedParams: ModelParams | null = null;

function loadParams(): ModelParams {
  if (cachedParams) return cachedParams;
  const paramsPath = path.join(process.cwd(), "model", "model_params.json");
  const raw = fs.readFileSync(paramsPath, "utf-8");
  cachedParams = JSON.parse(raw) as ModelParams;
  return cachedParams;
}

function optionLabel(options: Array<{ value: number; label: string }>, value: number): string {
  return options.find((o) => o.value === value)?.label ?? String(value);
}

const FEATURE_DISPLAY: Record<string, (input: PatientInput) => { label: string; valueText: string }> = {
  age: (i) => ({ label: "Age", valueText: `${i.age} yrs` }),
  trestbps: (i) => ({ label: "Resting BP", valueText: `${i.trestbps} mm Hg` }),
  chol: (i) => ({ label: "Cholesterol", valueText: `${i.chol} mg/dL` }),
  thalach: (i) => ({ label: "Max heart rate", valueText: `${i.thalach} bpm` }),
  oldpeak: (i) => ({ label: "ST depression", valueText: `${i.oldpeak.toFixed(1)} mm` }),
  sex: (i) => ({ label: "Sex", valueText: optionLabel(SEX_OPTIONS, i.sex) }),
  cp: (i) => ({ label: "Chest pain", valueText: optionLabel(CP_OPTIONS, i.cp) }),
  fbs: (i) => ({ label: "Fasting blood sugar", valueText: optionLabel(FBS_OPTIONS, i.fbs) }),
  restecg: (i) => ({ label: "Resting ECG", valueText: optionLabel(RESTECG_OPTIONS, i.restecg) }),
  exang: (i) => ({ label: "Exercise angina", valueText: optionLabel(EXANG_OPTIONS, i.exang) }),
  slope: (i) => ({ label: "ST slope", valueText: optionLabel(SLOPE_OPTIONS, i.slope) }),
  ca: (i) => ({ label: "Major vessels", valueText: optionLabel(CA_OPTIONS, i.ca) }),
  thal: (i) => ({ label: "Thalassemia", valueText: optionLabel(THAL_OPTIONS, i.thal) }),
};

export function predictHeartRisk(input: PatientInput): PredictionResponse {
  const params = loadParams();
  let z = params.intercept;
  const contributions: FeatureContribution[] = [];

  // 1. Numeric features (exact SimpleImputer -> StandardScaler -> dot product)
  params.numeric_features.forEach((col, idx) => {
    const rawVal = Number.isFinite(input[col]) ? input[col] : params.numeric_imputer_medians[col];
    const scaled = (rawVal - params.numeric_scaler_means[col]) / params.numeric_scaler_scales[col];
    const contrib = params.coefficients[idx] * scaled;
    z += contrib;
    const meta = FEATURE_DISPLAY[col](input);
    contributions.push({
      feature: col,
      label: meta.label,
      valueText: meta.valueText,
      logOdds: contrib,
    });
  });

  // 2. Categorical features (exact OneHotEncoder -> dot product)
  let offset = params.numeric_features.length;
  for (const col of params.categorical_features) {
    const val = Number.isInteger(input[col]) ? input[col] : params.categorical_imputer_modes[col];
    const cats = params.categorical_categories[col];
    let colContrib = 0;
    for (const cat of cats) {
      if (val === cat) {
        colContrib += params.coefficients[offset];
      }
      offset++;
    }
    z += colContrib;
    const meta = FEATURE_DISPLAY[col](input);
    contributions.push({
      feature: col,
      label: meta.label,
      valueText: meta.valueText,
      logOdds: colContrib,
    });
  }

  const probability = 1 / (1 + Math.exp(-z));
  const label: "High Risk" | "Low Risk" = probability >= params.threshold ? "High Risk" : "Low Risk";

  const topFactors = [...contributions]
    .sort((a, b) => Math.abs(b.logOdds) - Math.abs(a.logOdds))
    .slice(0, 6);

  return {
    label,
    probability,
    threshold: params.threshold,
    logOdds: z,
    topFactors,
    modelInfo: {
      modelType: params.model_type,
      uniqueRows: params.unique_rows,
      encodedFeatures: params.feature_names.length,
      dataset: params.dataset,
    },
  };
}
