import fs from "node:fs";
import path from "node:path";
import { RiskScreeningApp } from "@/components/risk-screening-app";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const paramsPath = path.join(process.cwd(), "model", "model_params.json");
  const params = JSON.parse(fs.readFileSync(paramsPath, "utf-8")) as {
    unique_rows: number;
    feature_names: string[];
  };

  return (
    <RiskScreeningApp
      modelMeta={{
        uniqueRows: params.unique_rows,
        encodedFeatures: params.feature_names.length,
      }}
    />
  );
}
