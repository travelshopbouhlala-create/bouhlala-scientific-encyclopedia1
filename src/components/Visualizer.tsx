import React from "react";
import { motion } from "motion/react";
import { Mic, Volume2 } from "lucide-react";

interface VisualizerProps {
  status: "idle" | "listening" | "speaking";
  onMicClick?: () => void;
  disabled?: boolean;
}

export default function Visualizer({ status, onMicClick, disabled }: VisualizerProps) {
  return (
    <div className="flex flex-col items-center justify-center py-6">
      <div className="relative flex items-center justify-center">
        {/* Ring animations for Listening state */}
        {status === "listening" && (
          <>
            <motion.div
              className="absolute h-36 w-36 rounded-full border-2 border-red-500/30"
              animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeOut" }}
            />
            <motion.div
              className="absolute h-36 w-36 rounded-full border border-red-500/20"
              animate={{ scale: [1, 2.4], opacity: [0.4, 0] }}
              transition={{ repeat: Infinity, duration: 2.2, ease: "easeOut", delay: 0.4 }}
            />
          </>
        )}

        {/* Ring animations for Speaking state */}
        {status === "speaking" && (
          <>
            <motion.div
              className="absolute h-36 w-36 rounded-full border-2 border-emerald-500/30"
              animate={{ scale: [1, 1.6, 1], opacity: [0.3, 0.8, 0.3] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute h-36 w-36 rounded-full border border-emerald-400/20"
              animate={{ scale: [1.2, 1.9, 1.2], opacity: [0.2, 0.6, 0.2] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut", delay: 0.2 }}
            />
          </>
        )}

        {/* Outer glowing border */}
        <div
          className={`absolute h-32 w-32 rounded-full blur-xl transition-all duration-700 ${
            status === "listening"
              ? "bg-red-500/20"
              : status === "speaking"
              ? "bg-emerald-500/20"
              : "bg-indigo-500/15"
          }`}
        />

        {/* The Core Assistant Button */}
        <motion.button
          id="assistant-trigger-btn"
          onClick={onMicClick}
          disabled={disabled}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`relative z-10 flex h-28 w-28 items-center justify-center rounded-full border transition-all duration-500 cursor-pointer shadow-xl ${
            status === "listening"
              ? "border-red-500 bg-red-950/40 text-red-400 shadow-red-950/50"
              : status === "speaking"
              ? "border-emerald-500 bg-emerald-950/40 text-emerald-400 shadow-emerald-950/50"
              : "border-indigo-500 bg-slate-900 text-indigo-400 hover:text-indigo-300 shadow-indigo-950/50"
          }`}
        >
          {status === "listening" ? (
            <div className="flex flex-col items-center">
              <Mic className="h-10 w-10 animate-pulse text-red-500" />
              <span className="mt-1 text-xs font-semibold tracking-wider text-red-400/80">أسمعك...</span>
            </div>
          ) : status === "speaking" ? (
            <div className="flex flex-col items-center">
              <Volume2 className="h-10 w-10 animate-bounce text-emerald-400" />
              <span className="mt-1 text-xs font-semibold tracking-wider text-emerald-400/80">أتحدث...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Mic className="h-10 w-10 text-indigo-400 transition-colors group-hover:text-indigo-300" />
              <span className="mt-1 text-xs font-medium tracking-wide text-slate-400">اضغط للتحدث</span>
            </div>
          )}
        </motion.button>
      </div>

      {/* Waveform Visualization during dynamic states */}
      <div className="mt-6 flex h-10 items-center gap-1.5 justify-center">
        {status === "idle" ? (
          <div className="text-xs text-slate-500 font-medium">Zarra جاهزة لتلقي أوامرك</div>
        ) : (
          Array.from({ length: 15 }).map((_, i) => {
            const heightValues =
              status === "listening"
                ? [10, 24, 12, 34, 10]
                : [14, 38, 20, 44, 14];
            return (
              <motion.div
                key={i}
                className={`w-1 rounded-full ${
                  status === "listening" ? "bg-red-500" : "bg-emerald-500"
                }`}
                animate={{
                  height: heightValues,
                }}
                transition={{
                  duration: 0.6 + (i % 5) * 0.1,
                  repeat: Infinity,
                  ease: "easeInOut",
                  repeatType: "mirror",
                  delay: i * 0.04,
                }}
                style={{ height: "10px" }}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
