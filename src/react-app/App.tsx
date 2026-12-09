import { useEffect, useState } from "react";
import "./App.css";

type Health = {
  success: boolean;
  service: string;
  status: string;
  message: string;
  timestamp: string;
};

function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function checkBackend() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) throw new Error(`API returned HTTP ${response.status}`);
      const data = (await response.json()) as Health;
      if (!data.success || data.service !== "GOLDMIND AI") {
        throw new Error("The backend responded, but its identity could not be verified.");
      }
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Could not reach the backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void checkBackend();
  }, []);

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="GOLDMIND AI home">
          <span className="brand-mark">G</span>
          <span>GOLDMIND <b>AI</b></span>
        </a>
        <span className="environment">BACKEND CONSOLE</span>
      </header>

      <section className="hero">
        <p className="eyebrow">TRADING INTELLIGENCE INFRASTRUCTURE</p>
        <h1>Clarity behind<br /><span>every decision.</span></h1>
        <p className="intro">GOLDMIND AI backend services and connection status.</p>
      </section>

      <section className="status-panel" aria-live="polite">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">SYSTEM HEALTH</p>
            <h2>API connection</h2>
          </div>
          <span className={`status-pill ${health ? "online" : loading ? "checking" : "offline"}`}>
            <i />{health ? "OPERATIONAL" : loading ? "CHECKING" : "OFFLINE"}
          </span>
        </div>

        <div className="status-body">
          <div className="status-icon">{health ? "✓" : loading ? "…" : "!"}</div>
          <div>
            <h3>{health ? "Backend connected" : loading ? "Connecting to backend" : "Connection unavailable"}</h3>
            <p>{health?.message ?? (loading ? "Checking the GOLDMIND AI health endpoint…" : error)}</p>
          </div>
        </div>

        <div className="details">
          <div><span>Service</span><strong>{health?.service ?? "GOLDMIND AI"}</strong></div>
          <div><span>Endpoint</span><strong>/api/health</strong></div>
          <div><span>Environment</span><strong>Cloudflare Workers</strong></div>
          <div><span>Last check</span><strong>{health?.timestamp ? new Date(health.timestamp).toLocaleString() : "—"}</strong></div>
        </div>

        <button className="refresh" onClick={() => void checkBackend()} disabled={loading}>
          {loading ? "Checking…" : "↻  Check connection"}
        </button>
      </section>

      <footer>
        <span>GOLDMIND AI</span>
        <span>Infrastructure preview · No live market feed connected</span>
      </footer>
    </main>
  );
}

export default App;
