import type { AnalysisResult } from "../types";
import { Disclaimer } from "./Disclaimer";

interface Props {
  result: AnalysisResult;
  onStartOver: () => void;
}

const RISK_STYLES: Record<string, { bg: string; border: string }> = {
  Low: { bg: "#D4EDDA", border: "#28A745" },
  Medium: { bg: "#FFF3CD", border: "#FFC107" },
  High: { bg: "#F8D7DA", border: "#DC3545" },
};

export function ResultScreen({ result, onStartOver }: Props) {
  const style = RISK_STYLES[result.risk_level] || RISK_STYLES.Medium;

  return (
    <div className="screen">
      <h1>Screening Results</h1>

      <div
        className="risk-card"
        style={{
          backgroundColor: style.bg,
          border: `3px solid ${style.border}`,
          borderRadius: "16px",
          padding: "24px",
          margin: "20px 0",
          textAlign: "center",
        }}
      >
        <p className="risk-label">Risk Level</p>
        <h2 className="risk-level">{result.risk_level}</h2>
        <p className="confidence-note">{result.confidence_note}</p>
      </div>

      <div className="result-section">
        <h3>What We Found</h3>
        <p>{result.reason_summary}</p>
      </div>

      <div className="result-section">
        <h3>Recommended Next Steps</h3>
        <p>{result.guidance}</p>
      </div>

      <Disclaimer />

      <div className="result-section disclaimer-box">
        <p>
          <strong>Disclaimer:</strong> {result.disclaimer}
        </p>
      </div>

      <button className="btn-primary" onClick={onStartOver}>
        Screen Again
      </button>
    </div>
  );
}
