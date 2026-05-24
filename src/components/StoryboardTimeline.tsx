import React, { useState } from "react";
import { Clock, Eye, Sparkles, RefreshCcw, Film, FilmIcon, Edit2, Check, X } from "lucide-react";
import { StoryboardScene } from "../types";

interface StoryboardTimelineProps {
  scenes: StoryboardScene[];
  currentTime: number;
  activeSceneIndex: number;
  onSceneSelect: (seconds: number) => void;
  onReRollImage: (sceneIndex: number, prompt: string) => Promise<void>;
  generatingSceneIndices: Record<number, boolean>;
  onUpdateSceneSubtitle: (sceneIndex: number, text: string) => void;
  onUpdateSceneTitle: (sceneIndex: number, text: string) => void;
}

export default function StoryboardTimeline({
  scenes,
  currentTime,
  activeSceneIndex,
  onSceneSelect,
  onReRollImage,
  generatingSceneIndices,
  onUpdateSceneSubtitle,
  onUpdateSceneTitle
}: StoryboardTimelineProps) {
  const [editingSubIdx, setEditingSubIdx] = useState<number | null>(null);
  const [editSubVal, setEditSubVal] = useState("");

  const [editingTitleIdx, setEditingTitleIdx] = useState<number | null>(null);
  const [editTitleVal, setEditTitleVal] = useState("");
  
  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const saveSubtitle = (idx: number) => {
    onUpdateSceneSubtitle(idx, editSubVal);
    setEditingSubIdx(null);
  };

  const saveTitle = (idx: number) => {
    onUpdateSceneTitle(idx, editTitleVal);
    setEditingTitleIdx(null);
  };

  return (
    <div className="bg-white/5 rounded-3xl border border-white/10 p-5 md:p-6 space-y-4 flex flex-col h-full backdrop-blur-xl relative overflow-hidden">
      <div className="flex justify-between items-center pb-3 border-b border-white/10 relative z-10">
        <div className="space-y-1">
          <h3 className="text-lg font-sans font-bold text-white flex items-center gap-2">
            <Film className="w-4 h-4 text-indigo-450" />
            Vlog Scenario & Segment Timelines
          </h3>
          <p className="text-xs text-slate-400">
            Interactive visual storyboard segments synchronized with audio playback timestamps
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 max-h-[600px] scroller-custom relative z-10">
        {scenes.map((scene, idx) => {
          const isActive = idx === activeSceneIndex;
          const isGenerating = !!generatingSceneIndices[idx];

          return (
            <div
              key={`${scene.id}-${idx}`}
              className={`group flex flex-col md:flex-row gap-4 p-4 rounded-2xl border transition-all ${
                isActive
                  ? "bg-indigo-650/[0.06] border-indigo-500/50 shadow-lg shadow-indigo-500/5"
                  : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
              }`}
            >
              {/* Scene Visual Preview/Thumbnail */}
              <div 
                onClick={() => onSceneSelect(scene.start)}
                className="relative w-full md:w-36 h-20 bg-zinc-950 rounded-xl border border-white/10 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer shadow-inner group"
              >
                {scene.imageUrl ? (
                  <img
                    src={scene.imageUrl}
                    alt={`Scene ${scene.id}`}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-700"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-[10px] text-slate-500">
                    <FilmIcon className="w-5 h-5 opacity-40 animate-pulse text-indigo-400" />
                    <span className="font-mono">No visual frame</span>
                  </div>
                )}
                {/* Duration Tag */}
                <div className="absolute top-1.5 left-1.5 bg-black/80 border border-white/10 px-1.5 py-0.5 rounded text-[9px] font-mono text-cyan-300 flex items-center gap-1 font-semibold">
                  <Clock className="w-2.5 h-2.5" />
                  {formatSeconds(scene.start)} - {formatSeconds(scene.end)}
                </div>

                {/* Status Indicator overlay */}
                {isActive && (
                  <div className="absolute bottom-1.5 right-1.5 bg-indigo-600 text-white font-mono text-[9px] font-bold px-1.5 rounded uppercase tracking-wider animate-pulse border border-indigo-400/30 shadow-md">
                    Active
                  </div>
                )}
              </div>

              {/* Scene Details */}
              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  {editingTitleIdx === idx ? (
                    <div className="flex-1 flex items-center gap-1.5 min-w-0">
                      <input
                        type="text"
                        value={editTitleVal}
                        onChange={(e) => setEditTitleVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveTitle(idx);
                          if (e.key === "Escape") setEditingTitleIdx(null);
                        }}
                        className="flex-1 bg-black/45 border border-white/20 rounded px-2.5 py-1 text-xs text-white font-medium focus:outline-none focus:border-indigo-400 min-w-0"
                        autoFocus
                      />
                      <button
                        onClick={() => saveTitle(idx)}
                        className="p-1 hover:bg-emerald-500/20 text-emerald-405 hover:text-emerald-300 rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingTitleIdx(null)}
                        className="p-1 hover:bg-rose-500/20 text-rose-455 hover:text-rose-300 rounded transition-colors shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-cyan-400/90 font-bold tracking-widest uppercase">
                          Scene #{scene.id} &bull; Frame Segment
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTitleIdx(idx);
                            setEditTitleVal(scene.actionDetails);
                          }}
                          className="p-0.5 text-slate-500 hover:text-white rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/5 cursor-pointer"
                          title="Edit scene title info"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                      <h4 
                        onClick={() => onSceneSelect(scene.start)}
                        className="text-white text-sm font-semibold truncate mt-0.5 cursor-pointer hover:underline"
                        title={scene.actionDetails}
                      >
                        {scene.actionDetails}
                      </h4>
                    </div>
                  )}

                  {/* Re-roll AI Image Button */}
                  <button
                    onClick={() => onReRollImage(idx, scene.visualPrompt)}
                    disabled={isGenerating}
                    title="Generate or recreate AI Scene visual"
                    className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-white/10 rounded-lg border border-white/10 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCcw className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin text-cyan-400" : ""}`} />
                  </button>
                </div>

                {/* Subtitle Editing Toggle */}
                {editingSubIdx === idx ? (
                  <div className="space-y-1 bg-black/20 p-2.5 rounded-xl border border-white/5">
                    <span className="text-slate-500 italic block text-[9px] font-mono uppercase tracking-widest font-bold">Editing Subtitles Transcript</span>
                    <div className="flex items-end gap-1.5">
                      <textarea
                        value={editSubVal}
                        onChange={(e) => setEditSubVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            saveSubtitle(idx);
                          }
                        }}
                        rows={2}
                        className="flex-1 bg-black/45 border border-white/20 rounded p-1.5 text-xs text-white leading-relaxed focus:outline-none focus:border-indigo-400 resize-none font-sans"
                        autoFocus
                      />
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => saveSubtitle(idx)}
                          className="p-1 bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-400 rounded-md transition-colors cursor-pointer"
                          title="Save changes"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingSubIdx(null)}
                          className="p-1 bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 rounded-md transition-colors cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => onSceneSelect(scene.start)}
                    className="text-xs leading-relaxed text-slate-300 border-l-2 border-indigo-500/40 pl-2.5 group-hover:border-cyan-400/40 cursor-pointer transition-colors relative group/sub"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 italic block text-[9px] font-mono mb-0.5 uppercase tracking-widest font-bold">Subtitles Transcript</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSubIdx(idx);
                          setEditSubVal(scene.subtitle);
                        }}
                        className="p-0.5 text-slate-500 hover:text-white rounded opacity-0 group-hover/sub:opacity-100 transition-opacity hover:bg-white/5 cursor-pointer"
                        title="Edit subtitle text"
                      >
                        <Edit2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                    <p className="italic text-[11px] leading-relaxed">
                      "{scene.subtitle}"
                    </p>
                  </div>
                )}

                {/* Scene Metadata overlay */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[9px] font-mono text-slate-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                    Palette: {scene.visualMetadata.colorPalette}
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                    Camera: {scene.visualMetadata.cameraMovement}
                  </span>
                  {scene.castFocus && (
                    <span className="text-[9px] font-mono text-indigo-350 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-505/20 font-semibold">
                      Cast: {scene.castFocus}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
