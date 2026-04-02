"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type TimerMode = "work" | "break";
type TimerStatus = "idle" | "running" | "paused";

const DEFAULT_WORK_MINUTES = 25;
const DEFAULT_BREAK_MINUTES = 5;

export default function PomodoroTimer() {
  const [mode, setMode] = useState<TimerMode>("work");
  const [status, setStatus] = useState<TimerStatus>("idle");
  const workMinutes = DEFAULT_WORK_MINUTES;
  const [breakMinutes, setBreakMinutes] = useState(DEFAULT_BREAK_MINUTES);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_WORK_MINUTES * 60);
  const [showConfig, setShowConfig] = useState(false);
  const [configBreak, setConfigBreak] = useState(DEFAULT_BREAK_MINUTES);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSeconds = mode === "work" ? workMinutes * 60 : breakMinutes * 60;
  const progress = secondsLeft / totalSeconds;

  const tick = useCallback(() => {
    setSecondsLeft((prev) => {
      if (prev <= 1) {
        setStatus("idle");
        return 0;
      }
      return prev - 1;
    });
  }, []);

  useEffect(() => {
    if (status === "running") {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status, tick]);

  const handleStart = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(mode === "work" ? workMinutes * 60 : breakMinutes * 60);
    }
    setStatus("running");
  };

  const handlePause = () => setStatus("paused");

  const handleReset = () => {
    setStatus("idle");
    setSecondsLeft(mode === "work" ? workMinutes * 60 : breakMinutes * 60);
  };

  const handleSwitchToBreak = () => {
    setStatus("idle");
    setMode("break");
    setSecondsLeft(breakMinutes * 60);
  };

  const handleSwitchToWork = () => {
    setStatus("idle");
    setMode("work");
    setSecondsLeft(workMinutes * 60);
  };

  const handleSaveConfig = () => {
    const val = Math.max(1, Math.min(60, configBreak));
    setBreakMinutes(val);
    setConfigBreak(val);
    if (mode === "break") setSecondsLeft(val * 60);
    setShowConfig(false);
  };

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeStr = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const circumference = 2 * Math.PI * 90;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* Mode tabs */}
      <div className="flex gap-2 pixel-tabs">
        <button
          onClick={handleSwitchToWork}
          className={`pixel-tab ${mode === "work" ? "active" : ""}`}
        >
          FOCO
        </button>
        <button
          onClick={handleSwitchToBreak}
          className={`pixel-tab ${mode === "break" ? "active" : ""}`}
        >
          DESCANSO
        </button>
      </div>

      {/* Timer ring */}
      <div className="relative flex items-center justify-center">
        <svg width="220" height="220" className="rotate-[-90deg]">
          <circle
            cx="110"
            cy="110"
            r="90"
            fill="none"
            stroke="#2d2d2d"
            strokeWidth="12"
          />
          <circle
            cx="110"
            cy="110"
            r="90"
            fill="none"
            stroke={mode === "work" ? "#e05252" : "#52a8e0"}
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="square"
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="pixel-time">{timeStr}</span>
          <span className="pixel-mode-label">
            {mode === "work" ? "TRABALHO" : "DESCANSO"}
          </span>
        </div>
      </div>

      {/* Control buttons */}
      <div className="flex flex-wrap justify-center gap-3">
        {status !== "running" ? (
          <button onClick={handleStart} className="pixel-btn pixel-btn-green">
            ▶ INICIAR
          </button>
        ) : (
          <button onClick={handlePause} className="pixel-btn pixel-btn-yellow">
            ❚❚ PAUSAR
          </button>
        )}
        <button onClick={handleReset} className="pixel-btn pixel-btn-gray">
          ↺ RESET
        </button>
        <button
          onClick={() => setShowConfig(true)}
          className="pixel-btn pixel-btn-blue"
        >
          ⚙ CONFIG
        </button>
      </div>

      {/* Config modal */}
      {showConfig && (
        <div className="pixel-modal-overlay" onClick={() => setShowConfig(false)}>
          <div
            className="pixel-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="pixel-modal-title">CONFIGURAR DESCANSO</h2>
            <div className="flex flex-col items-center gap-4 mt-4">
              <label className="pixel-label">Minutos de descanso:</label>
              <div className="flex items-center gap-3">
                <button
                  className="pixel-btn pixel-btn-gray px-3 py-2"
                  onClick={() => setConfigBreak((v) => Math.max(1, v - 1))}
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={configBreak}
                  onChange={(e) => setConfigBreak(Number(e.target.value))}
                  className="pixel-input w-16 text-center"
                />
                <button
                  className="pixel-btn pixel-btn-gray px-3 py-2"
                  onClick={() => setConfigBreak((v) => Math.min(60, v + 1))}
                >
                  +
                </button>
              </div>
              <div className="flex gap-3 mt-2">
                <button onClick={handleSaveConfig} className="pixel-btn pixel-btn-green">
                  SALVAR
                </button>
                <button
                  onClick={() => setShowConfig(false)}
                  className="pixel-btn pixel-btn-gray"
                >
                  CANCELAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
