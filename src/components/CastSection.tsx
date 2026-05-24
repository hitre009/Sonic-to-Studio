import React, { useState } from "react";
import { User, Sparkles, Volume2, Palette, Shield, ChevronRight } from "lucide-react";
import { CastMember } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface CastSectionProps {
  cast: CastMember[];
}

export default function CastSection({ cast }: CastSectionProps) {
  const [selectedID, setSelectedID] = useState<number>(0);

  if (!cast || cast.length === 0) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center text-sm text-slate-400 backdrop-blur-md">
        No specific speaker or narrative characters extracted yet. Try generating from a prompt or uploading a clear conversation log.
      </div>
    );
  }

  const activeFocus = cast[Math.min(selectedID, cast.length - 1)] || cast[0];

  return (
    <div className="bg-white/5 rounded-3xl border border-white/10 p-5 md:p-6 space-y-6 backdrop-blur-xl relative overflow-hidden">
      <div className="flex justify-between items-center pb-3 border-b border-white/10 relative z-10">
        <div className="space-y-1">
          <h3 className="text-lg font-sans font-bold text-white flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-400" />
            Vocal Cast & Persona Dossier
          </h3>
          <p className="text-xs text-slate-400">
            Persona profiles auto-fetched from audio tones, frequencies and dialogue contexts
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-semibold">
          {cast.length} Detected
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        {/* Left Hand: Member Selector */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[380px] overflow-y-auto scroller-custom pr-2">
          {cast.map((member, idx) => {
            const isActive = selectedID === idx;
            return (
              <button
                key={`${member.name}-${idx}`}
                onClick={() => setSelectedID(idx)}
                className={`w-full flex items-center justify-between text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? "bg-indigo-600/10 border-indigo-500/40 text-white shadow-lg shadow-indigo-500/5"
                    : "bg-white/[0.02] border-white/5 hover:border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg border ${
                    isActive ? "bg-indigo-600/20 border-indigo-500/30 text-indigo-300" : "bg-white/5 border-white/10 text-slate-400"
                  }`}>
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold">{member.name}</h4>
                    <span className="text-xs text-slate-400 line-clamp-1">{member.role}</span>
                  </div>
                </div>
                <ChevronRight className={`w-4 h-4 transition-transform ${isActive ? "text-indigo-400 translate-x-1" : "text-slate-500"}`} />
              </button>
            );
          })}
        </div>

        {/* Right Hand: Detailed Persona Profile Folder */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedID}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            className="lg:col-span-7 bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-4"
          >
            {/* Header / Badging */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex tracking-wider text-[10px] font-mono font-bold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded">
                  {activeFocus.role}
                </span>
                <h3 className="text-base font-bold text-white mt-2">{activeFocus.name}</h3>
              </div>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-300">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Profiles Logged</span>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-white/5 p-3.5 rounded-xl border border-white/10">
              {activeFocus.description}
            </p>

            {/* Spec grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
              <div className="space-y-1 bg-white/[0.03] border border-white/10 p-3.5 rounded-xl">
                <span className="flex items-center gap-2 text-xs font-mono text-indigo-300 font-semibold">
                  <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                  Voice Signature
                </span>
                <p className="text-sm text-slate-200 font-medium">
                  {activeFocus.voice || "Extracted audio resonance timbre"}
                </p>
              </div>

              <div className="space-y-1 bg-white/[0.03] border border-white/10 p-3.5 rounded-xl">
                <span className="flex items-center gap-2 text-xs font-mono text-indigo-300 font-semibold">
                  <Palette className="w-3.5 h-3.5 text-violet-400" />
                  Visual Persona/Attire
                </span>
                <p className="text-sm text-slate-200 font-medium line-clamp-2" title={activeFocus.appearance}>
                  {activeFocus.appearance || "Cinematic attire defaults"}
                </p>
              </div>
            </div>

            {/* Backstory Folder */}
            <div className="space-y-1 bg-white/[0.01] border border-white/5 p-3.5 rounded-xl text-xs leading-relaxed">
              <span className="flex items-center gap-2 text-indigo-300 font-mono tracking-widest uppercase text-[10px] font-bold">
                <Shield className="w-3 h-3 text-cyan-400" />
                Origin / Historical Dossier
              </span>
              <p className="text-slate-450 select-all leading-relaxed pt-1.5 p-0.5">
                {activeFocus.background}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
