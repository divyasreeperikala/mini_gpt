import { useState, useEffect } from "react";
import jsPDF from "jspdf";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [reply, setReply] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  /* ================= LOAD HISTORY ================= */
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("lectureHistory")) || [];
    setHistory(saved);
  }, []);

  /* ================= VOICE ================= */
  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const startSpeaking = () => {
    setIsSpeaking(true);
  };

  useEffect(() => {
    if (isSpeaking && reply) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(reply);
      speech.lang = "en-US";
      speech.rate = 0.95;
      window.speechSynthesis.speak(speech);
    }
  }, [isSpeaking, reply]);

  /* ================= API ================= */
  const handleUpload = async () => {
    if (!file) {
      alert("Please select an audio file");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("audio", file);

      const uploadRes = await fetch("http://localhost:5000/upload-audio", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadData.text || uploadData.text.trim().length < 3) {
        alert("Could not understand audio.");
        setLoading(false);
        return;
      }

      const gptRes = await fetch("http://localhost:5000/ask-gpt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: uploadData.text }),
      });

      const gptData = await gptRes.json();
      setReply(gptData.reply);
      setIsSpeaking(true);

      const newEntry = {
        id: Date.now(),
        notes: gptData.reply,
        time: new Date().toLocaleString(),
      };

      const updated = [newEntry, ...history];
      setHistory(updated);
      localStorage.setItem("lectureHistory", JSON.stringify(updated));
    } catch {
      alert("Something went wrong");
    }

    setLoading(false);
  };

  /* ================= ACTIONS ================= */
  const copyNotes = () => {
    navigator.clipboard.writeText(reply);
    alert("Notes copied!");
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    const lines = reply.replace(/\*\*/g, "").split("\n");
    let y = 10;

    lines.forEach((line) => {
      if (y > 280) {
        doc.addPage();
        y = 10;
      }
      doc.text(line, 10, y);
      y += 8;
    });

    doc.save("notes.pdf");
  };

  const regenerateNotes = async () => {
    setLoading(true);
    const res = await fetch("http://localhost:5000/ask-gpt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: reply }),
    });
    const data = await res.json();
    setReply(data.reply);
    setIsSpeaking(true);
    setLoading(false);
  };

  /* ================= FORMAT NOTES ================= */
  const formatNotes = (text) =>
    text.split("\n").map((line, index) => {
      let t = line.trim().replace(/\*\*/g, "");

      if (t === t.toUpperCase() && t.length > 3)
        return <div key={index} className="main-heading">{t}</div>;

      if (t.endsWith(":"))
        return <div key={index} className="sub-heading">{t}</div>;

      if (/^\d+\.|-/.test(t))
        return <div key={index} className="bullet">• {t.replace(/^\d+\.|-/, "")}</div>;

      return <div key={index} className="normal-text">{t}</div>;
    });

  /* ================= UI ================= */
  return (
    <div className="app-container">
      <div className="app-title">
        Mini GPT – Voice Notes Generator 🎧📘
      </div>

      {!reply && (
        <div className="hero-section">
          <p className="hero-subtitle">
            Upload a voice lecture and get <b>exam-ready notes instantly</b>
          </p>

          <input
            type="file"
            accept="audio/*"
            className="file-input"
            onChange={(e) => setFile(e.target.files[0])}
          />

          <button
            className="btn btn-primary hero-btn"
            onClick={handleUpload}
            disabled={loading}
          >
            {loading ? "⏳ Generating..." : "🎧 Generate Notes"}
          </button>
        </div>
      )}

      {reply && (
        <>
          <div className="button-group">
            {isSpeaking ? (
              <button className="btn btn-stop" onClick={stopSpeaking}>🔇 Stop</button>
            ) : (
              <button className="btn btn-start" onClick={startSpeaking}>🔊 Play</button>
            )}
          </div>

          {loading && <div className="loading-text">Processing lecture…</div>}

          <div className="main-layout">
            <div className="notes-container">
              <div className="notes-title">Generated Notes</div>
              {formatNotes(reply)}
            </div>

            <div className="side-panel">
              <div className="side-card">
                <div className="side-title">🕒 Lecture History</div>
                {history.slice(0, 5).map(h => (
                  <div
                    key={h.id}
                    className="history-item"
                    onClick={() => setReply(h.notes)}
                  >
                    📄 {h.time}
                  </div>
                ))}
              </div>

              <div className="side-card">
                <div className="side-title">⚡ Actions</div>
                <button className="action-btn" onClick={copyNotes}>📋 Copy</button>
                <button className="action-btn" onClick={downloadPDF}>📄 PDF</button>
                <button className="action-btn" onClick={regenerateNotes}>🔁 Regenerate</button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
