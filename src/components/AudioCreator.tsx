import React, { useState, useRef } from "react";
import { Upload, Mic, Play, Sparkles, AlertCircle, Headphones, ArrowRight, Radio } from "lucide-react";
import { motion } from "motion/react";

interface AudioCreatorProps {
  onAnalyzeAudio: (base64: string, mimeType: string, fileName: string) => Promise<void>;
  onSynthVlog: (idea: string, voice: string) => Promise<void>;
  isLoading: boolean;
  onSelectDemoPreset: (presetKey: string) => void;
}

const PRESETS = [
  {
    key: "scifi_exploration",
    title: "Project Kepler-9 Expedition Log",
    description: "Narration from Captain Valeria Vance detailing discovery of bioluminescent flora on a distant moon.",
    idea: "A dramatic sci-fi speech log of a female captain Vance finding beautiful glowing alien gardens on Kepler-9. The atmosphere is tense but awestruck with faint computer bleeps.",
    voice: "Kore"
  },
  {
    key: "mystery_foundry",
    title: "Chrono-Clockwork Foundry Vibe",
    description: "An eccentric engineer explaining his clockwork portal invention inside a steam-filled factory.",
    idea: "An old clockmaker named Barnaby explaining his time-travel pocketwatch draft inside a dusty, steam-filled copper factory. He speaks fast, with steam gears turning in the acoustic background.",
    voice: "Puck"
  },
  {
    key: "ocean_memorial",
    title: "The Silent Abyssal Reef",
    description: "A deep ocean marine biologist describing finding an ancient sunken golden city.",
    idea: "A deep oceanic report by Dr. Arthur Vance recording sounds from the Mariana Trench. He describes seeing towering golden gates covered in ancient algae as sonar pings sound around him.",
    voice: "Zephyr"
  }
];

export default function AudioCreator({
  onAnalyzeAudio,
  onSynthVlog,
  isLoading,
  onSelectDemoPreset
}: AudioCreatorProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "record" | "ai-synth">("ai-synth");
  
  // File upload state
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Recorder states
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  // AI sound maker state
  const [synthIdea, setSynthIdea] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("Kore");

  // Handle file import
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      setFileError("Invalid file type. Please upload an audio file (MP3, WAV, M4A, OGG).");
      return;
    }

    setFileError(null);
    processAudioFile(file);
  };

  const processAudioFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Str = (reader.result as string).split(",")[1];
      await onAnalyzeAudio(base64Str, file.type, file.name);
    };
    reader.onerror = () => {
      setFileError("Error reading the audio file.");
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("audio/")) {
      setFileError(null);
      processAudioFile(file);
    } else {
      setFileError("Please drop a valid audio file.");
    }
  };

  // Audio recording handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: "audio/wav" });
        setRecordedBlob(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      setIsRecording(true);
      setRecordDuration(0);
      setRecordedBlob(null);
      mediaRecorder.start();

      timerRef.current = window.setInterval(() => {
        setRecordDuration((prev) => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Recording blocked or error:", err);
      setFileError("Access to microphone was denied or failed. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const submitRecording = () => {
    if (!recordedBlob) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Str = (reader.result as string).split(",")[1];
      await onAnalyzeAudio(base64Str, "audio/wav", "voice_memo.wav");
    };
    reader.readAsDataURL(recordedBlob);
  };

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const submitSynth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!synthIdea.trim()) return;
    await onSynthVlog(synthIdea, selectedVoice);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 bg-white/5 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl relative overflow-hidden">
      {/* Decorative Mesh Circle inside the card */}
      <div className="absolute top-[-20%] right-[-20%] w-72 h-72 bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>

      {/* Intro Heading */}
      <div className="text-center md:text-left space-y-2 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-medium tracking-wider text-indigo-300 bg-indigo-500/10 border border-indigo-500/20">
          <Radio className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
          MULTI-MODAL SONIC DIRECTORS DECK
        </div>
        <h2 className="text-3xl font-sans font-bold tracking-tight text-white">
          AI Sound-to-Cinema Studio
        </h2>
        <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
          Upload any audio, record speech prompts, or use Gemini to narrate cinematic voiceovers into synced visual videos, cast list dossiers, and key metadata.
        </p>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-white/10 gap-1 overflow-x-auto scroller-hidden relative z-10">
        <button
          onClick={() => setActiveTab("ai-synth")}
          className={`flex items-center gap-2 pb-3 px-4 text-sm font-medium transition-colors border-b-2 outline-none ${
            activeTab === "ai-synth"
              ? "border-indigo-400 text-indigo-300"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sparkles className="w-4 h-4 text-indigo-400" />
          AI Script & Voice Synth
        </button>
        <button
          onClick={() => setActiveTab("upload")}
          className={`flex items-center gap-2 pb-3 px-4 text-sm font-medium transition-colors border-b-2 outline-none ${
            activeTab === "upload"
              ? "border-indigo-400 text-indigo-300"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Upload className="w-4 h-4 text-cyan-400" />
          Upload Sound File
        </button>
        <button
          onClick={() => setActiveTab("record")}
          className={`flex items-center gap-2 pb-3 px-4 text-sm font-medium transition-colors border-b-2 outline-none ${
            activeTab === "record"
              ? "border-indigo-400 text-indigo-300"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Mic className="w-4 h-4 text-violet-400" />
          Record Voice Input
        </button>
      </div>

      {/* Errors display */}
      {fileError && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/30 border border-red-500/30 text-red-200 text-sm relative z-10">
          <AlertCircle className="w-4.5 h-4.5 text-red-400 shrink-0 mt-0.5" />
          <span>{fileError}</span>
        </div>
      )}

      {/* Content Area */}
      <div className="min-h-[220px] relative z-10">
        {activeTab === "ai-synth" && (
          <div className="space-y-6">
            <form onSubmit={submitSynth} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-300 uppercase tracking-widest mb-2 font-semibold">
                  Movie Scenario, Theme & Narrative Plot
                </label>
                <textarea
                  value={synthIdea}
                  onChange={(e) => setSynthIdea(e.target.value)}
                  placeholder="e.g. A captain recording a deep space transmission about discovering bioluminescent alien ruins..."
                  disabled={isLoading}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/5 rounded-xl border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors resize-none leading-relaxed"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center pt-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-400 font-medium">Narrator Voice:</span>
                  <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1.5 rounded-lg border border-white/10">
                    {["Kore", "Puck", "Zephyr"].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSelectedVoice(v)}
                        className={`px-2.5 py-1 rounded text-xs transition-all ${
                          selectedVoice === v
                            ? "bg-indigo-600/20 text-indigo-300 font-semibold border border-indigo-500/30"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {v} ({v === "Kore" ? "Spirited" : v === "Puck" ? "Retro" : "Calm"})
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !synthIdea.trim()}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/30"
                >
                  {isLoading ? "Synthesizing Vlog..." : "Synthesize Movie Scenario"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Presets Grid */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <span className="block text-xs font-mono text-slate-400 uppercase tracking-widest font-semibold">
                Or Ignite From Cinematic Presets
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PRESETS.map((p) => (
                  <button
                    key={p.key}
                    disabled={isLoading}
                    onClick={() => {
                      setSynthIdea(p.idea);
                      setSelectedVoice(p.voice);
                      onSelectDemoPreset(p.key);
                    }}
                    className="flex flex-col items-start text-left p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 hover:border-indigo-500/30 transition-all cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="text-xs font-mono text-indigo-300 font-medium tracking-wider mb-2 flex items-center gap-1">
                      <Headphones className="w-3 h-3 text-cyan-400" />
                      {p.voice} Voice
                    </span>
                    <span className="text-sm font-semibold text-white mb-1 group-hover:text-cyan-300 transition-colors line-clamp-1">
                      {p.title}
                    </span>
                    <span className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {p.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "upload" && (
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center border-2 border-dashed border-white/10 hover:border-indigo-400/40 rounded-2xl p-8 bg-white/[0.02] hover:bg-white/[0.04] transition-all cursor-pointer text-center group"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="audio/*"
              className="hidden"
            />
            <div className="p-4 bg-white/5 rounded-full border border-white/10 group-hover:border-indigo-500/30 group-hover:bg-indigo-500/10 transition-all text-slate-400 group-hover:text-indigo-400 mb-4 shadow-inner">
              <Upload className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-white">
              {isLoading ? "Reading metadata..." : "Drag & Drop Audio file here"}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
              Supports MP3, WAV, OGG, or AAC. Characters, implicit speech, dialogue, mood notes and instrument segments are auto-fetched instantly.
            </p>
            <span className="inline-flex mt-4 text-xs bg-white/10 text-white hover:bg-white/15 px-4 py-1.5 rounded-full border border-white/10 font-medium tracking-wide">
              Browse Files
            </span>
          </div>
        )}

        {activeTab === "record" && (
          <div className="flex flex-col items-center justify-center p-6 border border-white/10 bg-white/[0.02] rounded-2xl">
            <div className="mb-4">
              {isRecording ? (
                <div className="relative flex items-center justify-center p-6 bg-rose-500/10 rounded-full border border-rose-500/30 animate-pulse">
                  <Mic className="w-10 h-10 text-rose-400" />
                  <span className="absolute inset-0 rounded-full bg-rose-500/15 animate-ping" />
                </div>
              ) : (
                <div className="p-6 bg-white/5 rounded-full border border-white/10 text-slate-300">
                  <Mic className="w-10 h-10" />
                </div>
              )}
            </div>

            <div className="text-center space-y-1 mb-6">
              <span className="block text-2xl font-mono text-zinc-100 font-bold tracking-tight">
                {formatTime(recordDuration)}
              </span>
              <span className="block text-xs text-slate-400">
                {isRecording ? "Recording high-fidelity vocal track..." : "Speak narration or scenario concepts"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={isLoading}
                  className="flex items-center gap-2 bg-white/10 border border-white/10 hover:bg-white/20 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                >
                  Start Mic Stream
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer"
                >
                  Stop Recording
                </button>
              )}

              {recordedBlob && !isRecording && (
                <button
                  type="button"
                  onClick={submitRecording}
                  disabled={isLoading}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer shadow-lg shadow-indigo-600/20 disabled:opacity-50"
                >
                  {isLoading ? "Extricating Details..." : "Extract & Analyze Scenario"}
                  <Play className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

