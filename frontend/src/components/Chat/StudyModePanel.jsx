/**
 * Pomodoro / Study Mode Panel
 * Pomodoro timer, focus mode toggle, session notes
 */
import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";

const PRESETS = [
  { label: "Pomodoro",    work: 25, break: 5  },
  { label: "Long Focus",  work: 50, break: 10 },
  { label: "Short Burst", work: 15, break: 3  },
];

function fmt(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function StudyModePanel({ isOpen, onClose }) {
  const [phase, setPhase]       = useState("work");   // "work" | "break"
  const [preset, setPreset]     = useState(PRESETS[0]);
  const [timeLeft, setTimeLeft] = useState(PRESETS[0].work * 60);
  const [running, setRunning]   = useState(false);
  const [session, setSession]   = useState(0);
  const [notes, setNotes]       = useState("");
  const intervalRef = useRef(null);

  const resetTimer = useCallback((p = preset, ph = phase) => {
    clearInterval(intervalRef.current);
    setRunning(false);
    setTimeLeft((ph === "work" ? p.work : p.break) * 60);
  }, [preset, phase]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            const nextPhase = phase === "work" ? "break" : "work";
            setPhase(nextPhase);
            if (phase === "work") { setSession((s) => s + 1); }
            setTimeLeft((nextPhase === "work" ? preset.work : preset.break) * 60);
            toast(phase === "work" ? "🎉 Pomodoro done! Take a break." : "💪 Break over! Back to work.", { duration: 4000 });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, phase, preset]);

  const switchPreset = (p) => {
    setPreset(p);
    setPhase("work");
    resetTimer(p, "work");
    setTimeLeft(p.work * 60);
  };

  const progress = phase === "work"
    ? 1 - timeLeft / (preset.work * 60)
    : 1 - timeLeft / (preset.break * 60);

  const circumference = 2 * Math.PI * 52;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm bg-surface-800 border border-surface-600 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-600 bg-gradient-to-r from-green-500/10 to-brand-teal/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-400 to-brand-teal flex items-center justify-center">
              <span className="text-base">🧠</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-100 text-sm">Study Mode</h2>
              <p className="text-[10px] text-gray-500">Pomodoro · Focus Rooms · Notes</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Preset selector */}
          <div className="flex gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => switchPreset(p)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  preset.label === p.label
                    ? "bg-green-500/10 text-green-400 border-green-500/30"
                    : "bg-surface-700 text-gray-500 border-surface-600 hover:text-gray-300"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Timer ring */}
          <div className="flex flex-col items-center">
            <div className="relative w-32 h-32">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#1e2433" strokeWidth="8" />
                <circle
                  cx="60" cy="60" r="52"
                  fill="none"
                  stroke={phase === "work" ? "#7c6af7" : "#10b981"}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - progress)}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-100 tabular-nums">{fmt(timeLeft)}</span>
                <span className={`text-[10px] font-medium mt-0.5 ${phase === "work" ? "text-accent" : "text-green-400"}`}>
                  {phase === "work" ? "FOCUS" : "BREAK"}
                </span>
              </div>
            </div>

            {/* Session counter */}
            <div className="flex items-center gap-1 mt-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`w-2.5 h-2.5 rounded-full ${i < (session % 4) ? "bg-accent" : "bg-surface-600"}`} />
              ))}
              <span className="text-[10px] text-gray-500 ml-2">{session} completed</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-2">
            <button
              onClick={() => setRunning((v) => !v)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                running ? "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20" : "btn-primary"
              }`}
            >
              {running ? "⏸ Pause" : "▶ Start"}
            </button>
            <button
              onClick={() => { setRunning(false); resetTimer(); setPhase("work"); setTimeLeft(preset.work * 60); }}
              className="btn-ghost border border-surface-500 px-4"
              title="Reset"
            >
              ↺
            </button>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs text-gray-400 block mb-1.5">📝 Session Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jot down your study notes here…"
              rows={3}
              className="input-field resize-none text-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
