import { Disclaimer } from "./Disclaimer";

interface Props {
  onStart: () => void;
}

export function WelcomeScreen({ onStart }: Props) {
  return (
    <div className="screen">
      <h1>SwallowGuard</h1>
      <p className="subtitle">Swallowing Difficulty Screening</p>

      <Disclaimer />

      <div className="instructions">
        <h2>How It Works</h2>
        <ol>
          <li>Hold your phone near your throat</li>
          <li>Press "Start Recording"</li>
          <li>Take a sip of water and swallow normally</li>
          <li>Press "Stop Recording"</li>
          <li>View your screening results</li>
        </ol>

        <h2>Tips for Best Results</h2>
        <ul>
          <li>Find a quiet room</li>
          <li>Have a glass of water ready</li>
          <li>Hold the phone 2-3 inches from your throat</li>
          <li>Swallow naturally - do not force it</li>
        </ul>
      </div>

      <button className="btn-primary" onClick={onStart}>
        Begin Screening
      </button>
    </div>
  );
}
