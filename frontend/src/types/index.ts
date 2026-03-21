export interface AnalysisResult {
  risk_level: "Low" | "Medium" | "High";
  confidence_note: string;
  reason_summary: string;
  guidance: string;
  disclaimer: string;
}

export type Screen = "welcome" | "recording" | "results";

export interface RecorderState {
  isRecording: boolean;
  isProcessing: boolean;
  audioBlob: Blob | null;
  error: string | null;
}
