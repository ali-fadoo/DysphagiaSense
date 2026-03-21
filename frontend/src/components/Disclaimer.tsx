const DISCLAIMER_TEXT =
  "SwallowGuard is a screening tool only. It is NOT a medical diagnosis. " +
  "Always consult a healthcare professional for medical advice.";

export function Disclaimer() {
  return (
    <div
      role="alert"
      style={{
        backgroundColor: "#FFF3CD",
        border: "2px solid #FFC107",
        borderRadius: "12px",
        padding: "12px 16px",
        margin: "16px 0",
        fontSize: "14px",
        lineHeight: "1.5",
        color: "#664D03",
      }}
    >
      <strong>Important:</strong> {DISCLAIMER_TEXT}
    </div>
  );
}
