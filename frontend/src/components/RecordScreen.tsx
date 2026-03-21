import { useRef } from "react";
import { Disclaimer } from "./Disclaimer";

interface Props {
  isRecording: boolean;
  audioBlob: Blob | null;
  uploadedFileName: string | null;
  error: string | null;
  isProcessing: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onFileSelected: (blob: Blob, name: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}

const ACCEPTED_TYPES = "audio/*,.mp3,.wav,.ogg,.webm,.m4a,.mp4,.flac,.aac";

export function RecordScreen({
  isRecording,
  audioBlob,
  uploadedFileName,
  error,
  isProcessing,
  onStartRecording,
  onStopRecording,
  onFileSelected,
  onSubmit,
  onBack,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file, file.name);
    }
    // Reset input so the same file can be re-selected if needed
    e.target.value = "";
  };

  const statusLabel = isRecording
    ? "Recording..."
    : uploadedFileName
      ? `File: ${uploadedFileName}`
      : audioBlob
        ? "Recording complete"
        : "Ready";

  return (
    <div className="screen">
      <h1>Record Swallow</h1>

      <Disclaimer />

      <div className="recording-area">
        <div className={`recording-indicator ${isRecording ? "active" : ""}`}>
          <span>{statusLabel}</span>
        </div>

        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}

        <div className="button-group">
          {!isRecording && !audioBlob && (
            <>
              <button className="btn-record" onClick={onStartRecording}>
                Start Recording
              </button>

              <div className="divider">
                <span>or</span>
              </div>

              <button
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                Upload Audio File
              </button>
              <p className="upload-hint">MP3, WAV, OGG, WebM, M4A, MP4…</p>
            </>
          )}

          {isRecording && (
            <button className="btn-stop" onClick={onStopRecording}>
              Stop Recording
            </button>
          )}

          {audioBlob && !isProcessing && (
            <>
              <button className="btn-primary" onClick={onSubmit}>
                Analyze Swallow
              </button>
              <button
                className="btn-secondary"
                onClick={onStartRecording}
              >
                Record Again
              </button>
              <button
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                Upload Different File
              </button>
            </>
          )}

          {isProcessing && (
            <div className="processing">
              <div className="spinner" />
              <p>Analyzing your swallow...</p>
            </div>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      <button className="btn-back" onClick={onBack}>
        Back to Instructions
      </button>
    </div>
  );
}
