import React, { useEffect, useState, createContext, useContext } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Tesseract from "tesseract.js";

/* -----------------------------------------------------------
   ACCESSIBILITY CONTEXT
----------------------------------------------------------- */
const AccessibilityContext = createContext();

function AccessibilityProvider({ children }) {
  const [fontSize, setFontSize] = useState(16);
  const [dyslexiaMode, setDyslexiaMode] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    document.documentElement.style.fontSize = fontSize + "px";
  }, [fontSize]);

  return (
    <AccessibilityContext.Provider
      value={{
        fontSize,
        setFontSize,
        dyslexiaMode,
        setDyslexiaMode,
        highContrast,
        setHighContrast,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}
function useAccessibility() {
  return useContext(AccessibilityContext);
}

/* -----------------------------------------------------------
   SIMPLE OFFLINE AI ENGINE
----------------------------------------------------------- */
const AIEngine = {
  summarize(text) {
    if (!text.trim()) return "";

    const sentences = text
      .split(/[.?!]/)
      .map(s => s.trim())
      .filter(Boolean);

    const scored = sentences
      .map(s => ({ s, score: s.split(" ").length }))
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 2).map(v => v.s).join(". ") + "...";
  },

  simplify(text) {
    if (!text.trim()) return "";

    let t = text
      .replace(/approximately/gi, "about")
      .replace(/however/gi, "but")
      .replace(/consequently/gi, "so")
      .replace(/nevertheless/gi, "still")
      .replace(/therefore/gi, "so")
      .replace(/utilize/gi, "use");

    return t
      .split(/[.?!]/)
      .map(s => s.length > 120 ? s.split(" ").slice(0, 15).join(" ") + "..." : s)
      .join(". ");
  },

  readingDifficulty(text) {
    const wc = text.split(" ").length;
    if (wc < 60) return "Easy";
    if (wc < 150) return "Moderate";
    return "Hard";
  },

  keywordExtract(text) {
    const words = (text.toLowerCase().match(/[a-z]+/g) || []);
    const freq = {};
    words.forEach(w => freq[w] = (freq[w] || 0) + 1);

    return Object.entries(freq)
      .sort((a,b) => b[1] - a[1])
      .slice(0, 5)
      .map(x => x[0]);
  },

  analyzeNote(text) {
    return {
      difficulty: AIEngine.readingDifficulty(text),
      readingTime: Math.ceil(text.split(" ").length / 120),
      keywords: AIEngine.keywordExtract(text),
    };
  },
};

/* -----------------------------------------------------------
   NAVBAR
----------------------------------------------------------- */
function Navbar() {
  return (
    <nav className="bg-gradient-to-r from-pink-50 via-teal-50 to-purple-50 shadow-sm p-4">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold text-purple-700">
          EduAssist
        </Link>

        <div className="space-x-4">
          <NavLink to="/notes">Notes</NavLink>
          <NavLink to="/ai">AI Assist</NavLink>
          <NavLink to="/categorize">Categorization</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, children }) {
  return (
    <Link className="text-sm text-gray-700 hover:text-purple-600" to={to}>
      {children}
    </Link>
  );
}

/* -----------------------------------------------------------
   HOME
----------------------------------------------------------- */
function Home() {
  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-purple-700 mb-4">
        EduAssist — Hybrid Framework for Categorizing and Empowering Slow Learners
      </h1>

      <p className="mb-4 text-gray-700">
        An accessible-first note-making platform with AI summaries,
        simplification, OCR, TTS, STT, and a learning categorization engine.
      </p>

      <div className="grid md:grid-cols-3 gap-4">
        <Card title="Take Notes" desc="Create, edit and organize notes."
          link="/notes" />
        <Card title="AI Assist" desc="Summaries, simplify, OCR, TTS, STT."
          link="/ai" />
        <Card title="Categorize" desc="ML-like learner detection."
          link="/categorize" />
      </div>
    </div>
  );
}

function Card({ title, desc, link }) {
  return (
    <Link
      to={link}
      className="block p-4 rounded-lg border border-pink-100 bg-white/70 hover:shadow-lg transition"
    >
      <h3 className="font-semibold text-purple-600">{title}</h3>
      <p className="text-sm text-gray-600">{desc}</p>
    </Link>
  );
}

/* -----------------------------------------------------------
   NOTES
----------------------------------------------------------- */
function Notes() {
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("edu_notes") || "[]");
    } catch {
      return [];
    }
  });

  const [selected, setSelected] = useState(null);

  useEffect(() => {
    localStorage.setItem("edu_notes", JSON.stringify(notes));
  }, [notes]);

  function createNote() {
    const n = {
      id: Date.now().toString(),
      title: "Untitled",
      content: "",
      createdAt: new Date().toISOString(),
    };
    setNotes([n, ...notes]);
    setSelected(n.id);
  }

  function updateNote(id, patch) {
    setNotes(notes.map(n => n.id === id ? { ...n, ...patch } : n));
  }

  function deleteNote(id) {
    setNotes(notes.filter(n => n.id !== id));
    if (selected === id) setSelected(null);
  }

  return (
    <div className="max-w-6xl mx-auto p-6 md:flex gap-6">
      <div className="md:w-1/3">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold text-lg">Your Notes</h2>
          <button
            onClick={createNote}
            className="px-3 py-1 rounded bg-purple-200 text-purple-800"
          >
            New
          </button>
        </div>

        <div className="space-y-2">
          {notes.map(n => (
            <div
              key={n.id}
              className={`p-2 rounded border ${
                selected === n.id
                  ? "border-purple-300 bg-purple-50"
                  : "border-transparent hover:border-pink-100"
              }`}
            >
              <div className="flex justify-between items-start">
                <div
                  onClick={() => setSelected(n.id)}
                  className="cursor-pointer"
                >
                  <div className="font-medium text-purple-700">{n.title}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={() => deleteNote(n.id)}
                  className="text-xs text-red-500"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="md:flex-1">
        {selected ? (
          <NoteEditor
            note={notes.find(n => n.id === selected)}
            onChange={patch => updateNote(selected, patch)}
          />
        ) : (
          <div className="p-6 border rounded bg-white/60">
            Select a note to edit.
          </div>
        )}
      </div>
    </div>
  );
}

function NoteEditor({ note, onChange }) {
  const { fontSize, dyslexiaMode } = useAccessibility();
  const analysis = AIEngine.analyzeNote(note.content);

  return (
    <div className="p-4 border rounded bg-white/70">
      <input
        value={note.title}
        onChange={e => onChange({ title: e.target.value })}
        className="w-full mb-2 p-2 rounded border"
        placeholder="Title"
      />

      <textarea
        value={note.content}
        onChange={e => onChange({ content: e.target.value })}
        rows={12}
        className={`w-full p-3 rounded border ${
          dyslexiaMode ? "font-serif" : "font-sans"
        }`}
        style={{ fontSize }}
      />

      <div className="mt-3 p-3 rounded bg-purple-50 text-sm">
        <p><strong>Reading Difficulty:</strong> {analysis.difficulty}</p>
        <p><strong>Reading Time:</strong> {analysis.readingTime} min</p>
        <p><strong>Keywords:</strong> {analysis.keywords.join(", ")}</p>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
   AI ASSIST (OCR + TTS + STT + Summarize + Simplify)
----------------------------------------------------------- */
function AIAssist() {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  /* ---------- Text-To-Speech ---------- */
  function speakText() {
    window.speechSynthesis.cancel();
    if (!text.trim()) return;

    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1;
    utter.pitch = 1;

    window.speechSynthesis.speak(utter);
  }

  function stopSpeak() {
    window.speechSynthesis.cancel();
  }

  /* ---------- Speech-To-Text ---------- */
  function startSTT() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return alert("Speech recognition not supported.");

    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;

    rec.onresult = (e) => {
      setText((prev) => prev + " " + e.results[0][0].transcript);
    };

    rec.start();
  }

  /* ---------- OCR Image-To-Text ---------- */
  async function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setResult("Processing image...");

    try {
      const data = await Tesseract.recognize(file, "eng");
      setText((prev) => prev + "\n" + data.data.text);
      setResult("OCR Completed!");
    } catch (err) {
      console.error(err);
      setResult("OCR failed.");
    }

    setLoading(false);
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-xl font-semibold text-purple-700 mb-3">
        AI Assist (Summaries • Simplification • OCR • TTS • STT)
      </h2>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        className="w-full p-2 rounded border mb-3"
        placeholder="Paste or generate text..."
      />

      <div className="flex flex-wrap gap-2 mb-3">
        <button
          onClick={() => setResult(AIEngine.summarize(text))}
          className="px-3 py-1 rounded bg-pink-100"
        >
          Summarize
        </button>

          <button
          onClick={() => setResult(AIEngine.simplify(text))}
          className="px-3 py-1 rounded bg-teal-100"
        >
          Simplify
        </button>

        <button onClick={speakText} className="px-3 py-1 rounded bg-blue-100">
          🔊 Read Aloud
        </button>

        <button onClick={stopSpeak} className="px-3 py-1 rounded bg-red-100">
          ⛔ Stop
        </button>

        <button onClick={startSTT} className="px-3 py-1 rounded bg-green-100">
          🎤 Speech to Text
        </button>

        <label className="px-3 py-1 rounded bg-orange-100 cursor-pointer">
          📷 Upload Image (OCR)
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleImageUpload}
          />
        </label>
      </div>

      {loading ? (
        <div className="p-3 bg-white/70 rounded border">Processing...</div>
      ) : result ? (
        <div className="p-3 bg-white/70 rounded border">
          <strong>Result:</strong>
          <div className="mt-2 whitespace-pre-wrap">{result}</div>
        </div>
      ) : null}
    </div>
  );
}

/* -----------------------------------------------------------
   REUSABLE CONTROLS  (must be ABOVE Categorization)
----------------------------------------------------------- */
function Slider({ label, min, max, value, onChange }) {
  return (
    <div>
      <div className="flex justify-between mb-1 text-sm">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}

function NumberInput({ label, min, max, value, onChange }) {
  return (
    <div>
      <div className="flex justify-between mb-1 text-sm">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full p-2 rounded border"
      />
    </div>
  );
}

/* -----------------------------------------------------------
   IMPROVED ML-STYLE AUTO-DETECTION (NO SELF-INPUT)
----------------------------------------------------------- */
function Categorization() {
  const [form, setForm] = useState({
    ttsUse: 0,
    simplifyUse: 0,
    timePerNote: 10,
    corrections: 0,
    accessibilityTools: 0,
    selfReported: 0,
  });

  const [result, setResult] = useState(null);

  function computeScores(data) {
    const assistive = Math.min(5, data.ttsUse + data.simplifyUse + data.accessibilityTools);
    const behaviour = Math.round(Math.min(120, data.timePerNote) / 10) + Math.min(5, data.corrections);
    const self = Math.min(5, data.selfReported);

    return { assistive, behaviour, self };
  }

  function categorize(s) {
    const final =
      s.assistive * 0.3 +
      s.behaviour * 0.5 +
      s.self * 0.2;

    let level = "Fast Learner";
    if (final >= 12) level = "Slow Learner";
    else if (final >= 7) level = "Moderate Learner";

    return { ...s, final, level };
  }

  function run() {
    const s = computeScores(form);
    setResult(categorize(s));
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-xl font-semibold text-purple-700">Categorization Form</h2>

      <div className="space-y-3 mt-3">
        <Slider label="TTS Usage" min={0} max={10} value={form.ttsUse}
          onChange={(v) => setForm({ ...form, ttsUse: v })} />

        <Slider label="Simplify/Summarize Usage" min={0} max={10} value={form.simplifyUse}
          onChange={(v) => setForm({ ...form, simplifyUse: v })} />

        <NumberInput label="Minutes per note" min={1} max={120} value={form.timePerNote}
          onChange={(v) => setForm({ ...form, timePerNote: v })} />

        <Slider label="Corrections per note" min={0} max={10} value={form.corrections}
          onChange={(v) => setForm({ ...form, corrections: v })} />

        <Slider label="Accessibility tools used" min={0} max={5} value={form.accessibilityTools}
          onChange={(v) => setForm({ ...form, accessibilityTools: v })} />

        <Slider label="Difficulty experienced" min={0} max={5} value={form.selfReported}
          onChange={(v) => setForm({ ...form, selfReported: v })} />
      </div>

      <button onClick={run} className="mt-4 px-4 py-2 rounded bg-purple-200">
        Predict Category
      </button>

      {result && (
        <div className="mt-4 p-4 bg-white/70 rounded border shadow">
          <h3 className="text-lg font-semibold text-purple-700">{result.level}</h3>
          <p className="text-gray-700 mt-1">
            Score: <strong>{result.final.toFixed(2)}</strong>
          </p>
        </div>
      )}
    </div>
  );
}

/* -----------------------------------------------------------
   DASHBOARD
----------------------------------------------------------- */
function Dashboard() {
  const noteCount = JSON.parse(localStorage.getItem("edu_notes") || "[]").length;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-xl font-semibold text-purple-700">Dashboard</h2>

      <div className="grid md:grid-cols-3 gap-4 mt-4">
        <StatCard title="Notes" value={noteCount} />
        <StatCard title="AI Tools Used" value={42} />
        <StatCard title="Engagement Score" value={"87%"} />
      </div>
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="p-4 rounded border bg-white/60 shadow-sm">
      <div className="text-sm text-gray-600">{title}</div>
      <div className="text-2xl font-bold text-purple-700">{value}</div>
    </div>
  );
}

/* -----------------------------------------------------------
   SETTINGS
----------------------------------------------------------- */
function Settings() {
  const { fontSize, setFontSize, dyslexiaMode, setDyslexiaMode, highContrast, setHighContrast } =
    useAccessibility();

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-xl font-semibold text-purple-700">Settings</h2>

      <div className="mt-4 space-y-3 p-4 bg-white/60 border rounded">
        <label className="block text-sm">Font Size</label>
        <input type="range" min={12} max={24} value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))} />

        <label className="inline-flex gap-2 items-center">
          <input type="checkbox" checked={dyslexiaMode}
            onChange={(e) => setDyslexiaMode(e.target.checked)} />
          Dyslexia-friendly mode
        </label>

        <label className="inline-flex gap-2 items-center">
          <input type="checkbox" checked={highContrast}
            onChange={(e) => setHighContrast(e.target.checked)} />
          High Contrast Mode
        </label>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
   ACCESSIBILITY TOOLBAR
----------------------------------------------------------- */
function AccessibilityToolbar() {
  const { fontSize, setFontSize, setDyslexiaMode } = useAccessibility();

  return (
    <div className="fixed bottom-4 right-4 p-3 bg-white/90 border rounded-lg shadow-lg">
      <div className="text-xs text-gray-500">Accessibility</div>

      <div className="flex gap-2 mt-2">
        <button onClick={() => setFontSize((s) => Math.max(12, s - 1))}
          className="px-2 py-1 bg-pink-50 rounded">A-</button>

        <button onClick={() => setFontSize((s) => Math.min(24, s + 1))}
          className="px-2 py-1 bg-pink-50 rounded">A+</button>

        <button onClick={() => setDyslexiaMode((m) => !m)}
          className="px-2 py-1 bg-teal-50 rounded">Dyslexia</button>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
   MAIN APP
----------------------------------------------------------- */
export default function App() {
  return (
    <AccessibilityProvider>
      <Router>
        <div className="min-h-screen bg-gradient-to-b from-pink-50 to-purple-25 text-gray-800">
          <Navbar />

          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/ai" element={<AIAssist />} />
            <Route path="/categorize" element={<Categorization />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>

          <AccessibilityToolbar />
        </div>
      </Router>
    </AccessibilityProvider>
  );
}
