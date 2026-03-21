import { useState } from "react";
import type { Screen, AnalysisResult } from "./types";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { RecordScreen } from "./components/RecordScreen";
import { ResultScreen } from "./components/ResultScreen";
import { useAudioRecorder } from "./hooks/useAudioRecorder";
import { analyzeSwallow } from "./services/api";
import "./App.css";

export default function App() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const { state, startRecording, stopRecording, reset, setState } =
    useAudioRecorder();

  const handleFileSelected = (blob: Blob, name: string) => {
    reset();
    setUploadedFileName(name);
    setState({ isRecording: false, isProcessing: false, audioBlob: blob, error: null });
  };

  const handleSubmit = async () => {
    if (!state.audioBlob) return;
    setState((prev) => ({ ...prev, isProcessing: true, error: null }));
    try {
      const analysisResult = await analyzeSwallow(state.audioBlob);
      setResult(analysisResult);
      setScreen("results");
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isProcessing: false,
        error:
          err instanceof Error
            ? err.message
            : "Analysis failed. Please try again.",
      }));
    }
  };

  const handleStartOver = () => {
    reset();
    setResult(null);
    setUploadedFileName(null);
    setScreen("welcome");
  };

  return (
    <div className="app-container">
      {screen === "welcome" && (
        <WelcomeScreen onStart={() => setScreen("recording")} />
      )}
      {screen === "recording" && (
        <RecordScreen
          isRecording={state.isRecording}
          audioBlob={state.audioBlob}
          uploadedFileName={uploadedFileName}
          error={state.error}
          isProcessing={state.isProcessing}
          onStartRecording={() => {
            setUploadedFileName(null);
            startRecording();
          }}
          onStopRecording={stopRecording}
          onFileSelected={handleFileSelected}
          onSubmit={handleSubmit}
          onBack={() => {
            reset();
            setUploadedFileName(null);
            setScreen("welcome");
          }}
        />
      )}
      {screen === "results" && result && (
        <ResultScreen result={result} onStartOver={handleStartOver} />
      )}
    </div>
  );
}
