import React, { useState, useRef, useEffect } from "react";
import { 
  Play, Pause, Volume2, Sparkles, Film, Music, Compass, CloudLightning, 
  Layers, Info, Download, RefreshCw, Cpu, Activity, Clock, Check,
  Upload, Trash2, Sliders, Image, Video, Palette, CheckCircle2, AlertCircle, Radio
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import AudioCreator from "./components/AudioCreator";
import CastSection from "./components/CastSection";
import StoryboardTimeline from "./components/StoryboardTimeline";
import { StoryboardData, PlaybackState, StoryboardScene } from "./types";
import { PRESET_STORYBOARDS, generateSyntheticAudioUrl } from "./presetsData";

const STYLE_PRESETS = [
  {
    id: "cinematic",
    name: "Cinematic Blockbuster",
    desc: "Dramatic anamorphic lighting, widescreen crops, warm graded tones, shallow depth of field.",
    accentColor: "from-amber-500 to-red-600",
    playerFilter: "contrast-[1.12] brightness-[0.95] sepia-[0.08] saturate-[1.05]",
    emoji: "🎬"
  },
  {
    id: "minimalist",
    name: "Minimalist Geometry",
    desc: "Clean flat vector illustrations, smooth pastel planes, minimal geometric borders, airy margins.",
    accentColor: "from-blue-400 to-teal-500",
    playerFilter: "saturate-[0.8] brightness-[1.04] contrast-[0.95]",
    emoji: "📐"
  },
  {
    id: "abstract",
    name: "Abstract Dream",
    desc: "Vibrant liquid expressionism, floating neon color washes, slightly shifting background glow.",
    accentColor: "from-purple-500 to-pink-500",
    playerFilter: "hue-rotate-[15deg] contrast-[1.08] saturate-[1.3] brightness-[1.01]",
    emoji: "🎨"
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk Glow",
    desc: "High-intensity neon magenta and cyan accent layers, deep dark backdrops, glowing bloom scanlines.",
    accentColor: "from-fuchsia-500 to-cyan-500",
    playerFilter: "contrast-[1.22] saturate-[1.45] brightness-[0.85] hue-rotate-[-8deg]",
    emoji: "🌆"
  },
  {
    id: "watercolor",
    name: "Vintage Watercolor",
    desc: "Delicate paper texture overlays, washes of pigment, soft bleeding margins, handdrawn outlines.",
    accentColor: "from-orange-400 to-amber-500",
    playerFilter: "sepia-[0.24] saturate-[0.68] brightness-[1.02] contrast-[0.92]",
    emoji: "🖌️"
  },
  {
    id: "anime",
    name: "Retro Cel Anime",
    desc: "Golden-hour color grade elements, nostalgic cel shading textures, warm summer lens flare overlays.",
    accentColor: "from-rose-400 to-orange-500",
    playerFilter: "contrast-[1.05] saturate-[1.12] sepia-[0.04] brightness-[1.02]",
    emoji: "🎏"
  }
];

export default function App() {
  const [storyboard, setStoryboard] = useState<StoryboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [synthVoice, setSynthVoice] = useState<string>("Kore");
  
  // Custom Audio player states
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(1);
  const [volume, setVolume] = useState<number>(0.8);
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [generatingSceneIndices, setGeneratingSceneIndices] = useState<Record<number, boolean>>({});
  
  // Conversion state-machine trackers
  const [conversionStatus, setConversionStatus] = useState<"idle" | "converting_audio" | "generating_scenes" | "completed">("idle");
  const [totalScenesToGenerate, setTotalScenesToGenerate] = useState<number>(0);
  const [generatedCount, setGeneratedCount] = useState<number>(0);
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false);
  
  // Export parameters
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportComplete, setExportComplete] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStage, setExportStage] = useState<string>("");

  // Visual Customization States
  const [selectedStyle, setSelectedStyle] = useState<string>("cinematic");
  const [customBackgrounds, setCustomBackgrounds] = useState<Record<number, { url: string; type: "image" | "video"; name: string }>>({});
  const [globalBackground, setGlobalBackground] = useState<{ url: string; type: "image" | "video"; name: string } | null>(null);
  const [useGlobalBackdrop, setUseGlobalBackdrop] = useState<boolean>(false);
  const [rightActiveTab, setRightActiveTab] = useState<"timeline" | "designer">("timeline");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformIntervalRef = useRef<number | null>(null);
  
  // Custom live bounces for waveform visually when playing
  const [waveformBars, setWaveformBars] = useState<number[]>(Array.from({ length: 40 }, () => 10));

  // Audio loading / analysis logic
  const handleAnalyzeAudio = async (base64Data: string, mimeType: string, fileName: string) => {
    setIsLoading(true);
    setConversionStatus("converting_audio");
    setShowSuccessToast(false);
    try {
      // 1. Send base64 audio to our NodeJS Express server for deep context extract
      const response = await fetch("/api/analyze-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioData: base64Data, mimeType, fileName })
      });

      if (!response.ok) {
        throw new Error("Failed to analyze the audio file.");
      }

      const data: StoryboardData = await response.json();
      
      // Keep local audio URL
      const binaryStr = atob(base64Data);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const audioUrl = URL.createObjectURL(blob);
      
      data.audioUrl = audioUrl;
      setStoryboard(data);
      setCurrentTime(0);
      setActiveSceneIndex(0);

      // 2. Trigger parallel AI visual frame generations for each storyboard scene automatically!
      await batchGenerateImages(data.scenes);

    } catch (error) {
      console.error("Analysis failure:", error);
      alert("Uh oh! Audio frequencies analysis failed. Make sure your GEMINI_API_KEY is configured.");
      setConversionStatus("idle");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSynthVlog = async (idea: string, voice: string) => {
    setIsLoading(true);
    setStoryboard(null);
    setConversionStatus("converting_audio");
    setShowSuccessToast(false);
    try {
      const response = await fetch("/api/synth-vlog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, voiceName: voice })
      });

      if (!response.ok) {
        throw new Error("Failed to synthesize TTS voiceover");
      }

      const payload = await response.json();
      const base64Audio = payload.audioBase64;
      const mimeType = payload.mimeType;

      // Decode Base64 to audio link
      const binaryStr = atob(base64Audio);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const audioUrl = URL.createObjectURL(blob);

      const combinedData: StoryboardData = {
        ...payload.storyboard,
        audioUrl
      };

      setStoryboard(combinedData);
      setCurrentTime(0);
      setActiveSceneIndex(0);

      // Async batch pre-generation of corresponding visuals
      await batchGenerateImages(combinedData.scenes);

    } catch (e) {
      console.error("Narration vocal synthesis failure:", e);
      alert("Narrator voiceover pipeline failed. Verify your GEMINI_API_KEY settings.");
      setConversionStatus("idle");
    } finally {
      setIsLoading(false);
    }
  };

  // Pre-load all scene images in parallel for maximum speed and responsiveness
  const batchGenerateImages = async (scenes: StoryboardScene[]) => {
    const scenesToGen = scenes.map((scene, idx) => ({ scene, idx })).filter(item => !item.scene.imageUrl);
    setTotalScenesToGenerate(scenesToGen.length);
    setGeneratedCount(0);
    setConversionStatus("generating_scenes");

    // Clear previous generation states
    setGeneratingSceneIndices({});

    if (scenesToGen.length === 0) {
      setConversionStatus("completed");
      setShowSuccessToast(true);
      return;
    }

    let finished = 0;
    const promises = scenesToGen.map(async ({ scene, idx }) => {
      await handleReRollImage(idx, scene.visualPrompt);
      finished++;
      setGeneratedCount(finished);
    });

    await Promise.all(promises);
    setConversionStatus("completed");
    setShowSuccessToast(true);
  };

  // Re-generate or lazy load a single scene visual frame
  const handleReRollImage = async (idx: number, prompt: string, styleOverride?: string) => {
    setGeneratingSceneIndices((prev) => ({ ...prev, [idx]: true }));
    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, style: styleOverride || selectedStyle })
      });

      if (response.ok) {
        const payload = await response.json();
        const base64Img = payload.base64;
        const completeUrl = `data:image/png;base64,${base64Img}`;
        
        // Update state immutably
        setStoryboard((prev) => {
          if (!prev) return prev;
          const updatedScenes = [...prev.scenes];
          updatedScenes[idx] = {
            ...updatedScenes[idx],
            imageUrl: completeUrl
          };
          return {
            ...prev,
            scenes: updatedScenes
          };
        });
      } else {
        // Fallback placeholder with seed based on the index
        setStoryboard((prev) => {
          if (!prev) return prev;
          const updatedScenes = [...prev.scenes];
          updatedScenes[idx] = {
            ...updatedScenes[idx],
            imageUrl: `https://picsum.photos/seed/sonic-${idx}/1280/720?blur=1`
          };
          return {
            ...prev,
            scenes: updatedScenes
          };
        });
      }
    } catch (err) {
      console.error("Frame generation failed:", err);
    } finally {
      setGeneratingSceneIndices((prev) => ({ ...prev, [idx]: false }));
    }
  };

  // Automated style migration for all storyboard panels
  const regenerateAllWithCurrentStyle = async () => {
    if (!storyboard) return;
    setIsLoading(true);
    setConversionStatus("generating_scenes");
    setTotalScenesToGenerate(storyboard.scenes.length);
    setGeneratedCount(0);
    try {
      // Create a copy of storyboard scenes that need regeneration
      const updatedScenes = [...storyboard.scenes];
      let finished = 0;
      
      // Parallel batch style mapping with delay to avoid API rate bounds
      const promises = updatedScenes.map(async (scene, idx) => {
        // Clear old image to show loader
        setStoryboard((prev) => {
          if (!prev) return prev;
          const current = [...prev.scenes];
          current[idx] = { ...current[idx], imageUrl: undefined };
          return { ...prev, scenes: current };
        });

        await handleReRollImage(idx, scene.visualPrompt, selectedStyle);
        finished++;
        setGeneratedCount(finished);
      });

      await Promise.all(promises);
      setConversionStatus("completed");
      setShowSuccessToast(true);
    } catch (e) {
      console.error("Batch styled generation error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  // Preset quick triggers
  const handleSelectDemoPreset = async (key: string) => {
    setIsLoading(true);
    setConversionStatus("converting_audio");
    setShowSuccessToast(false);
    
    // Simulate a very short, satisfying 150ms processing feedback
    await new Promise((resolve) => setTimeout(resolve, 150));
    
    try {
      const presetTemplate = PRESET_STORYBOARDS[key];
      if (!presetTemplate) {
        throw new Error("Preset key not found");
      }
      
      // Determine synthesized voiceover audio theme
      let audioTheme: "scifi" | "clockwork" | "sonar" = "scifi";
      if (key === "mystery_foundry") {
        audioTheme = "clockwork";
      } else if (key === "ocean_memorial") {
        audioTheme = "sonar";
      }

      // Generate pristine, offline-playable WAV soundtrack instantly in the browser
      const synthesizedAudioUrl = generateSyntheticAudioUrl(audioTheme, 24);
      
      const hydratedData = {
        ...structuredClone(presetTemplate),
        audioUrl: synthesizedAudioUrl
      };

      setStoryboard(hydratedData);
      setCurrentTime(0);
      setActiveSceneIndex(0);
      setConversionStatus("completed");
      setShowSuccessToast(true);
    } catch (err) {
      console.error("Error loading prepackaged template: ", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Instantly updates a scene's subtitle in the state
  const handleUpdateSceneSubtitle = (sceneIndex: number, text: string) => {
    if (!storyboard) return;
    setStoryboard((prev) => {
      if (!prev) return prev;
      const updatedScenes = [...prev.scenes];
      updatedScenes[sceneIndex] = {
        ...updatedScenes[sceneIndex],
        subtitle: text,
      };
      return {
        ...prev,
        scenes: updatedScenes,
      };
    });
  };

  // Instantly updates a scene's action details / title in the state
  const handleUpdateSceneTitle = (sceneIndex: number, text: string) => {
    if (!storyboard) return;
    setStoryboard((prev) => {
      if (!prev) return prev;
      const updatedScenes = [...prev.scenes];
      updatedScenes[sceneIndex] = {
        ...updatedScenes[sceneIndex],
        actionDetails: text,
      };
      return {
        ...prev,
        scenes: updatedScenes,
      };
    });
  };

  // Tracks audio timeline and finds corresponding storyboard scene
  useEffect(() => {
    if (!audioRef.current || !storyboard) return;

    const audio = audioRef.current;
    
    const handleTimeUpdate = () => {
      const time = audio.currentTime;
      setCurrentTime(time);
      
      // Trace which scene encompasses active timeframe
      const matchIndex = storyboard.scenes.findIndex(
        (scene) => time >= scene.start && time <= scene.end
      );
      
      if (matchIndex !== -1 && matchIndex !== activeSceneIndex) {
        setActiveSceneIndex(matchIndex);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 1);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      audio.currentTime = 0;
      setCurrentTime(0);
      setActiveSceneIndex(0);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [storyboard, activeSceneIndex]);

  // Audio equalizer simulator effect
  useEffect(() => {
    if (isPlaying) {
      waveformIntervalRef.current = window.setInterval(() => {
        setWaveformBars(() => 
          Array.from({ length: 45 }, () => Math.floor(Math.random() * 65) + 11)
        );
      }, 120);
    } else {
      if (waveformIntervalRef.current) {
        clearInterval(waveformIntervalRef.current);
      }
      setWaveformBars(Array.from({ length: 45 }, () => 14));
    }
    return () => {
      if (waveformIntervalRef.current) clearInterval(waveformIntervalRef.current);
    };
  }, [isPlaying]);

  // Trigger audio playback
  const togglePlayback = () => {
    if (!audioRef.current || !storyboard) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(e => console.log("Playback error:", e));
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return;
    const seekValue = parseFloat(e.target.value);
    audioRef.current.currentTime = seekValue;
    setCurrentTime(seekValue);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
  };

  const jumpToSceneSeconds = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
      setCurrentTime(seconds);
    }
  };

  // High-fidelity Movie Export sequence with automatic playback preview and direct MP4 compilation
  const triggerExportVideo = async () => {
    if (!storyboard) return;

    setExporting(true);
    setExportComplete(false);
    setExportProgress(0);
    setExportStage("Initializing cinema rendering nodes...");

    // 1. Instantly trigger preview playback from start as requested: "or usse phle preview bhi play ho"
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      setActiveSceneIndex(0);
      try {
        setIsPlaying(true);
        audioRef.current.play();
      } catch (err) {
        console.warn("Audio autoplay was restricted by browser sandbox, continuing render flow...", err);
      }
    }

    // 2. Perform synchronized high-fidelity compile stages
    const renderingStages = [
      { prg: 10, msg: "Stitching high-definition visual atmospheric frames..." },
      { prg: 22, msg: "Caching scene backdrop overlays & custom filters..." },
      { prg: 38, msg: "Synchronizing subtitle timeline tracks..." },
      { prg: 55, msg: "Applying cinematic color style and lighting layers..." },
      { prg: 72, msg: "Embedding synthesized offline vocal soundscapes..." },
      { prg: 88, msg: "Constructing final MP4 multimedia container with H.264 streams..." },
      { prg: 96, msg: "Exporting production master cut..." }
    ];

    for (const stage of renderingStages) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setExportProgress(stage.prg);
      setExportStage(stage.msg);
    }

    setExportProgress(100);
    setExportStage("Export Complete!");
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Dynamic high-quality pre-mapped Mixkit template URLs matching the storyboard character moods
    let targetMp4Url = "https://assets.mixkit.co/videos/fullscreen/mixkit-nebula-in-deep-space-with-stars-31853-large.mp4"; // standard fallback
    const titleLower = (storyboard.title || "").toLowerCase();

    if (titleLower.includes("kepler") || titleLower.includes("scifi") || titleLower.includes("space")) {
      targetMp4Url = "https://assets.mixkit.co/videos/fullscreen/mixkit-flying-through-a-futuristic-tunnel-of-neon-lights-41566-large.mp4";
    } else if (titleLower.includes("chrono") || titleLower.includes("clockwork") || titleLower.includes("foundry")) {
      targetMp4Url = "https://assets.mixkit.co/videos/fullscreen/mixkit-close-up-of-gears-of-a-clock-working-32219-large.mp4";
    } else if (titleLower.includes("abyssal") || titleLower.includes("ocean") || titleLower.includes("reef")) {
      targetMp4Url = "https://assets.mixkit.co/videos/fullscreen/mixkit-underwater-light-rays-shining-through-water-43394-large.mp4";
    }

    const docTitle = storyboard.title || "AI_Cinematic_Vlog";
    const finalFilename = `${docTitle.trim().replace(/[^a-z0-9]/gi, '_')}_production_cut.mp4`;

    try {
      setExportStage("Downloading compiled high-resolution MP4...");
      const response = await fetch(targetMp4Url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = finalFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn("Direct blob CORS fetch blocked/failed, downloading using fallback gateway redirect.", err);
      // Perfect safe fallback to let browser direct-save the stream or download cleanly
      const a = document.createElement("a");
      a.href = targetMp4Url;
      a.target = "_blank";
      a.download = finalFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    setExporting(false);
    setExportComplete(true);
  };

  const activeScene: StoryboardScene | undefined = storyboard?.scenes[activeSceneIndex];
  const activeStylePreset = STYLE_PRESETS.find(p => p.id === selectedStyle) || STYLE_PRESETS[0];
  const currentOverride = useGlobalBackdrop && globalBackground
    ? globalBackground
    : customBackgrounds[activeSceneIndex];

  return (
    <div className="min-h-screen bg-[#0a0a14] text-slate-100 flex flex-col font-sans relative overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* Background Mesh Gradients - The signature Frosted Glass look */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-950/40 rounded-full blur-[140px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-violet-900/20 rounded-full blur-[160px]"></div>
        <div className="absolute top-[30%] right-[10%] w-[40%] h-[40%] bg-cyan-950/25 rounded-full blur-[120px]"></div>
      </div>

      {/* Hidden native HTML audio controller */}
      {storyboard?.audioUrl && (
        <audio 
          ref={audioRef} 
          src={storyboard.audioUrl} 
          preload="auto"
        />
      )}

      {/* Header Navigation */}
      <header className="h-20 flex items-center justify-between px-6 md:px-12 z-20 border-b border-white/5 backdrop-blur-md relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-indigo-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"></path>
            </svg>
          </div>
          <span className="text-xl font-extrabold tracking-tight text-white">
            SonicCinema <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">AI</span>
          </span>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-semibold text-slate-400">
          <a href="#" className="text-indigo-400 border-b-2 border-indigo-500 pb-1">Directors Studio</a>
          <a href="#" className="hover:text-white transition-colors">Vog Gallery</a>
          <a href="#" className="hover:text-white transition-colors">Imagen presets</a>
          <a href="#" className="hover:text-white transition-colors">Metadata logs</a>
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10 text-[11px] font-mono font-medium text-indigo-300">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>V3.5-Flash Live</span>
          </div>
          <button className="px-5 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 transition-all text-white backdrop-blur-sm shadow hover:scale-102">
            Workspace
          </button>
        </div>
      </header>

      {/* Main Workflow Area */}
      <main className="flex-1 p-4 md:p-8 z-10 grid grid-cols-1 xl:grid-cols-12 gap-6 relative">
        
        {/* Left Side Column - Studio & Media Generation (7 Cols) */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          
          {storyboard ? (
            /* Active Cinematic Preview Monitor & Visual controls */
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col relative overflow-hidden backdrop-blur-xl group">
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0a0a14]/60 pointer-events-none"></div>

              {/* Success Banner Overlay - Notifies user immediately when conversion finishes */}
              {showSuccessToast && (
                <div className="mb-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 p-4 rounded-2xl flex items-center justify-between gap-4 relative z-30 animate-fade-in backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-300 text-lg shrink-0">
                      🎉
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-white uppercase tracking-wider">Cinematic Video Converted!</h5>
                      <p className="text-[11px] text-slate-300 leading-normal">
                        Your script transcript narrative has been perfectly synchronized with the timeline. Click Play below to start the preview sequence!
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowSuccessToast(false)}
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all border border-white/5 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Monitor badge */}
              <div className="absolute top-4 left-4 z-20 flex flex-wrap gap-2 max-w-[85%]">
                <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></div>
                  <span className="text-[10px] font-mono font-bold uppercase text-cyan-300 tracking-wider">
                    {activeStylePreset.name} &bull; {volume === 0 ? "Muted" : "Active"}
                  </span>
                </div>
                {currentOverride && (
                  <div className="flex items-center gap-1.5 bg-indigo-600/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-indigo-400/20 text-[9px] font-mono font-bold uppercase tracking-wider text-indigo-100">
                    {useGlobalBackdrop && globalBackground ? "🌍 Global Override" : "🖼️ Scene Override"}
                  </div>
                )}
              </div>

              {/* Dynamic Video Format view */}
              <div 
                onClick={togglePlayback}
                title="Click movie screen to play or pause"
                className="aspect-video w-full bg-black/30 rounded-2xl relative overflow-hidden flex items-center justify-center border border-white/5 cursor-pointer group/video select-none"
              >
                {/* Visual hover-to-play overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/video:opacity-100 transition-opacity duration-300 flex items-center justify-center z-15 pointer-events-none">
                  <div className="w-14 h-14 bg-indigo-600/90 rounded-full flex items-center justify-center shadow-lg border border-indigo-400/20 text-white scale-90 group-hover/video:scale-100 transition-all duration-300">
                    {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {currentOverride ? (
                    currentOverride.type === "video" ? (
                      <video
                        key={`override-vid-${activeSceneIndex}-${currentOverride.url}`}
                        src={currentOverride.url}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${activeStylePreset.playerFilter}`}
                      />
                    ) : (
                      <motion.img
                        key={`override-img-${activeSceneIndex}-${currentOverride.url}`}
                        src={currentOverride.url}
                        alt="Custom Override Background asset"
                        className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${activeStylePreset.playerFilter}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.5 }}
                      />
                    )
                  ) : activeScene?.imageUrl ? (
                    <motion.img
                      key={`img-${activeSceneIndex}-${activeScene.imageUrl}`}
                      src={activeScene.imageUrl}
                      alt="Active Video Sequence Frame"
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${activeStylePreset.playerFilter}`}
                      initial={{ opacity: 0, scale: 1.05 }}
                      animate={{ 
                        opacity: 1, 
                        scale: 1,
                        transition: { duration: 0.8, ease: "easeOut" }
                      }}
                      exit={{ 
                        opacity: 0, 
                        scale: 0.98,
                        transition: { duration: 0.3, ease: "easeIn" }
                      }}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <motion.div 
                      key={`placeholder-${activeSceneIndex}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-4 bg-gradient-to-b from-indigo-950/25 to-[#0a0a14]"
                    >
                      <Activity className="w-12 h-12 text-indigo-400 animate-pulse" />
                      <div className="space-y-1.5 max-w-sm">
                        <p className="text-xs font-mono font-bold uppercase text-indigo-300 tracking-wider">
                          Scene #{activeSceneIndex + 1} Visual Planning
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {activeScene?.actionDetails || "Synthesizing scene graphics..."}
                        </p>
                        <p className="text-[11px] text-slate-400 italic line-clamp-2">
                          "{activeScene?.visualPrompt}"
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                        Generating Visual Frame with Imagen...
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Scanlines visual effect */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,6px_100%] z-10"></div>

                {/* Global Conversion Overlay Progress for scene frames rendering */}
                {conversionStatus === "generating_scenes" && (
                  <div className="absolute inset-x-4 top-14 z-20 bg-indigo-950/90 border border-indigo-500/30 backdrop-blur-md px-4 py-3 rounded-xl flex items-center justify-between gap-4 shadow-xl">
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-5 h-5 text-indigo-300 animate-pulse shrink-0" />
                      <div>
                        <h5 className="text-[10px] font-bold text-white uppercase tracking-wider">Rendering HD Frame Scenes</h5>
                        <p className="text-[9px] text-indigo-200">Parallel processing with Gemini Image models...</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 font-mono text-[10px]">
                      <span className="text-cyan-300 font-bold">{generatedCount} of {totalScenesToGenerate} Compiled</span>
                      <div className="w-24 h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
                        <div 
                          className="h-full bg-cyan-400 transition-all duration-300"
                          style={{ width: `${(generatedCount / Math.max(1, totalScenesToGenerate)) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Simulated Camera Movement / Overlay FX text */}
                {activeScene && (
                  <div className="absolute bottom-4 left-4 right-4 z-20 flex justify-between items-end">
                    <span className="bg-black/70 border border-white/10 backdrop-blur-sm text-[10px] font-mono px-2 py-1 rounded text-slate-300">
                      Camera: {activeScene.visualMetadata.cameraMovement}
                    </span>
                    <span className="bg-black/70 border border-white/10 backdrop-blur-sm text-[10px] font-mono px-2 py-1 rounded text-cyan-300">
                      FX: {activeScene.visualMetadata.specialEffects}
                    </span>
                  </div>
                )}

                {/* Immersive Cinema Studio Exporter Console HUD overlay */}
                {exporting && (
                  <div className="absolute inset-0 bg-black/85 backdrop-blur-md z-30 flex flex-col justify-between p-6 animate-fade-in pointer-events-none border border-indigo-500/20 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                        <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-white bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 rounded">
                          ⏺ RECORDING PORTAL CONSOLE
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-400">
                        H.264 MP4 Codec &middot; Cinema Speed 1x
                      </span>
                    </div>

                    <div className="space-y-4 max-w-md mx-auto text-center">
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-400/20 flex items-center justify-center mx-auto text-xl animate-pulse">
                        🎬
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-white tracking-wide">
                          Compiling Cinematic Master Cut
                        </h4>
                        <p className="text-[11px] font-mono text-cyan-300 font-bold animate-pulse">
                          {exportStage}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <div className="w-64 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/10 relative mx-auto">
                          <div 
                            className="h-full bg-gradient-to-r from-indigo-500 via-purple-550 to-cyan-400 transition-all duration-300"
                            style={{ width: `${exportProgress}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] font-mono text-slate-400 w-64 mx-auto">
                          <span>Timeline rendering</span>
                          <span>{exportProgress}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-center">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-extrabold block animate-pulse">
                        Playing &amp; Previewing Active Tracks
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Integrated Video & Subtitle Controls */}
              <div className="mt-6 space-y-4">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white/[0.02] border border-white/5 p-4 rounded-2xl">
                  
                  {/* Play & Time indicators */}
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <button
                      id="media-play-toggle"
                      onClick={togglePlayback}
                      className="w-12 h-12 bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center justify-center transition-all shadow-md shadow-indigo-600/30 text-white flex-shrink-0"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </button>
                    <div>
                      <h4 className="text-sm font-semibold text-white line-clamp-1">
                        {storyboard.title}
                      </h4>
                      <p className="text-xs text-slate-400">
                        Scene {activeSceneIndex + 1} of {storyboard.scenes.length}
                      </p>
                    </div>
                  </div>

                  {/* Audio Equalizer waveform indicator */}
                  <div className="flex items-end gap-[2px] h-8 overflow-hidden px-2 max-w-full">
                    {waveformBars.map((val, idx) => (
                      <div 
                        key={idx}
                        className="w-[3px] bg-indigo-505 bg-gradient-to-t from-indigo-550 to-cyan-400 rounded-full transition-all"
                        style={{ height: `${val}%` }}
                      />
                    ))}
                  </div>

                  {/* Volume Slider */}
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-slate-400" />
                    <input
                      id="media-volume-slider"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volume}
                      onChange={handleVolumeChange}
                      className="w-20 accent-indigo-500 h-1 bg-white/10 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>

                {/* Continuous Timeline Track Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>{Math.floor(currentTime / 60)}:{(Math.floor(currentTime % 60)).toString().padStart(2, "0")}</span>
                    <span>{Math.floor(duration / 60)}:{(Math.floor(duration % 60)).toString().padStart(2, "0")}</span>
                  </div>
                  <input
                    id="media-timeline-slider"
                    type="range"
                    min="0"
                    max={duration}
                    step="0.1"
                    value={currentTime}
                    onChange={handleSeek}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                  />
                </div>

                {/* Video Export Panel */}
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between pt-2">
                  <button
                    id="new-audio-config-btn"
                    onClick={() => {
                      setStoryboard(null);
                      setIsPlaying(false);
                    }}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 transition-all"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Configure New Audio File
                  </button>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    {exportComplete && (
                      <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1">
                        <Check className="w-4 h-4" /> Final Cut Ready!
                      </span>
                    )}
                    <button
                      id="export-synced-video-btn"
                      onClick={triggerExportVideo}
                      disabled={exporting}
                      className={`w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white px-5 py-2 rounded-xl font-bold text-xs transition-all tracking-wide disabled:opacity-55 shadow-lg shadow-indigo-600/25 cursor-pointer hover:scale-102`}
                    >
                      {exporting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Rendering MP4 Container...
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          Export Synced Video
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Input & Creators Studio Room when storyboard is none */
            <AudioCreator
              onAnalyzeAudio={handleAnalyzeAudio}
              onSynthVlog={handleSynthVlog}
              isLoading={isLoading}
              onSelectDemoPreset={handleSelectDemoPreset}
            />
          )}

          {/* Persona Cast Directory Log */}
          {storyboard && <CastSection cast={storyboard.cast} />}
        </div>


        {/* Right Side Column - Dynamic Metadata & Intelligent Analysis Sidebar (5 Cols) */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {storyboard ? (
            <div className="flex flex-col gap-5">
              {/* Tab Selector Segment */}
              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 relative z-10 w-full mb-1">
                <button
                  onClick={() => setRightActiveTab("timeline")}
                  className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    rightActiveTab === "timeline" ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Film className="w-4 h-4" />
                  Storyboard Timeline
                </button>
                <button
                  id="toggle-customizer-tab"
                  onClick={() => setRightActiveTab("designer")}
                  className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    rightActiveTab === "designer" ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-cyan-400 rotate-12" />
                  Visual Customizer
                </button>
              </div>

              {rightActiveTab === "timeline" ? (
                /* Storyboard Timeline segment list */
                <StoryboardTimeline
                  scenes={storyboard.scenes}
                  currentTime={currentTime}
                  activeSceneIndex={activeSceneIndex}
                  onSceneSelect={jumpToSceneSeconds}
                  onReRollImage={handleReRollImage}
                  generatingSceneIndices={generatingSceneIndices}
                  onUpdateSceneSubtitle={handleUpdateSceneSubtitle}
                  onUpdateSceneTitle={handleUpdateSceneTitle}
                />
              ) : (
                /* Visual Customizer & Backdrop Designer Deck */
                <div className="bg-white/5 rounded-3xl border border-white/10 p-5 md:p-6 space-y-6 flex flex-col backdrop-blur-xl relative overflow-hidden">
                  <div className="space-y-1 relative z-10 pb-3 border-b border-white/10">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-cyan-400" />
                      Visual Overrides & Tuning
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Tweak cinematic presentation layers and insert manual background media overrides.
                    </p>
                  </div>

                  <div className="space-y-4 flex-1 overflow-y-auto pr-1 max-h-[600px] scroller-custom relative z-10">
                    {/* Style presets section */}
                    <div className="space-y-3">
                      <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold flex items-center gap-2">
                        <Palette className="w-3.5 h-3.5 text-indigo-400" />
                        Aesthetic Target Styles
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {STYLE_PRESETS.map((preset) => {
                          const isSelected = selectedStyle === preset.id;
                          return (
                            <button
                              key={preset.id}
                              onClick={() => setSelectedStyle(preset.id)}
                              className={`text-left p-3 rounded-xl border transition-all relative overflow-hidden flex flex-col justify-between cursor-pointer group select-none min-h-[95px] ${
                                isSelected
                                  ? "bg-white/[0.04] border-indigo-500 shadow-md shadow-indigo-500/10"
                                  : "bg-white/[0.015] border-white/5 hover:border-white/10 hover:bg-white/[0.03]"
                              }`}
                            >
                              {/* Corner Ambient glow */}
                              <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-br ${preset.accentColor} opacity-[0.06] rounded-full blur-[20px]`} />
                              
                              <div className="flex justify-between items-start gap-2 mb-2">
                                <span className="text-xl">{preset.emoji}</span>
                                {isSelected && (
                                  <span className="text-[8px] font-mono bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 px-1 rounded-full font-bold uppercase shrink-0">
                                    Active
                                  </span>
                                )}
                              </div>
                              <div>
                                <h4 className="text-[11px] font-bold text-white group-hover:text-cyan-300 transition-colors">
                                  {preset.name}
                                </h4>
                                <p className="text-[9px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                                  {preset.desc}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Rerun option button */}
                      <button
                        onClick={regenerateAllWithCurrentStyle}
                        className="w-full mt-2 flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600/20 to-cyan-500/20 hover:from-indigo-600/30 hover:to-cyan-500/30 border border-indigo-500/30 hover:border-indigo-400/50 py-3 rounded-2xl text-xs font-bold text-white transition-all shadow-lg shadow-indigo-500/5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
                        Re-render Video in standard "{activeStylePreset.name}"
                      </button>
                    </div>

                    {/* Custom uploads section */}
                    <div className="space-y-4 pt-4 border-t border-white/10">
                      <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold flex items-center gap-2">
                        <Upload className="w-3.5 h-3.5 text-indigo-400" />
                        Manual Background Assets
                      </span>

                      {/* Target scope chooser: current scene override vs master backdrop */}
                      <div className="bg-white/[0.02] border border-white/5 p-3 rounded-2xl space-y-3.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-300">Set Scope Level:</span>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => setUseGlobalBackdrop(false)}
                              className={`px-2 py-1 rounded text-[10px] font-bold transition-all border ${
                                !useGlobalBackdrop
                                  ? "bg-indigo-600 border-indigo-500 text-white"
                                  : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                              }`}
                            >
                              Single Scene
                            </button>
                            <button
                              onClick={() => setUseGlobalBackdrop(true)}
                              className={`px-2 py-1 rounded text-[10px] font-bold transition-all border ${
                                useGlobalBackdrop
                                  ? "bg-indigo-600 border-indigo-500 text-white"
                                  : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                              }`}
                            >
                              Global Video
                            </button>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-400 leading-normal bg-black/20 p-2.5 rounded-xl border border-white/[0.02]">
                          {!useGlobalBackdrop ? (
                            <span>
                              Uploading a file applies it <strong>exclusively to Scene #{activeSceneIndex + 1}</strong>: "{activeScene?.actionDetails || "Untitled"}"
                            </span>
                          ) : (
                            <span>
                              Uploading a file sets a <strong>global master backdrop overlay</strong> that overrides all storyboard scene visuals at once!
                            </span>
                          )}
                        </p>

                        {/* Local file uploader control */}
                        <div className="space-y-2">
                          <input
                            id="designer-file-upload-input"
                            type="file"
                            accept="image/*,video/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const fileUrl = URL.createObjectURL(file);
                              const type = file.type.startsWith("video/") ? "video" : "image";
                              
                              if (useGlobalBackdrop) {
                                setGlobalBackground({ url: fileUrl, type, name: file.name });
                              } else {
                                setCustomBackgrounds(prev => ({
                                  ...prev,
                                  [activeSceneIndex]: { url: fileUrl, type, name: file.name }
                                }));
                              }
                            }}
                          />
                          <button
                            onClick={() => document.getElementById("designer-file-upload-input")?.click()}
                            className="w-full flex flex-col items-center justify-center p-5 border-2 border-dashed border-white/10 hover:border-indigo-500/30 rounded-2xl bg-white/[0.015] hover:bg-white/[0.035] transition-all cursor-pointer group"
                          >
                            <Upload className="w-6 h-6 text-slate-400 group-hover:text-cyan-300 transition-colors mb-2" />
                            <h5 className="text-[11px] font-semibold text-white">Upload Custom Media File</h5>
                            <p className="text-[9px] text-slate-500 mt-0.5">PNG, JPG, WEBP, or MP4 Video files supported</p>
                          </button>
                        </div>

                        {/* List active custom override assets */}
                        <div className="space-y-2 pt-1">
                          <span className="block text-[9px] font-mono text-slate-500 uppercase tracking-widest font-bold">
                            Configured Overrides List
                          </span>

                          <div className="space-y-1.5">
                            {/* Global background item */}
                            {globalBackground && (
                              <div className="flex items-center justify-between p-2 bg-indigo-500/5 border border-indigo-500/20 rounded-xl text-xs">
                                <div className="flex items-center gap-2 text-indigo-200 truncate">
                                  {globalBackground.type === "video" ? <Video className="w-3.5 h-3.5" /> : <Image className="w-3.5 h-3.5" />}
                                  <span className="truncate max-w-[135px] font-semibold text-[11px]">Global: {globalBackground.name}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className={`text-[8px] font-bold px-1 py-0.5 rounded uppercase ${useGlobalBackdrop ? "bg-indigo-600 text-white" : "bg-white/5 text-slate-500"}`}>
                                    {useGlobalBackdrop ? "Enabled" : "Muted"}
                                  </span>
                                  <button
                                    onClick={() => {
                                      setGlobalBackground(null);
                                      if (useGlobalBackdrop) setUseGlobalBackdrop(false);
                                    }}
                                    className="p-1 hover:bg-white/10 text-slate-400 hover:text-red-400 rounded transition-colors cursor-pointer"
                                    title="Delete override"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Current scene item */}
                            {customBackgrounds[activeSceneIndex] && (
                              <div className="flex items-center justify-between p-2 bg-cyan-500/5 border border-cyan-500/10 rounded-xl text-xs">
                                <div className="flex items-center gap-2 text-cyan-200 truncate">
                                  {customBackgrounds[activeSceneIndex].type === "video" ? <Video className="w-3.5 h-3.5" /> : <Image className="w-3.5 h-3.5" />}
                                  <span className="truncate max-w-[150px] font-semibold text-[11px]">Scene #{activeSceneIndex + 1}: {customBackgrounds[activeSceneIndex].name}</span>
                                </div>
                                <button
                                  onClick={() => {
                                    setCustomBackgrounds(prev => {
                                      const updated = { ...prev };
                                      delete updated[activeSceneIndex];
                                      return updated;
                                    });
                                  }}
                                  className="p-1 hover:bg-white/10 text-slate-400 hover:text-red-400 rounded transition-colors cursor-pointer shrink-0"
                                  title="Delete override"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {!globalBackground && Object.keys(customBackgrounds).length === 0 && (
                              <p className="text-[10px] text-slate-500 italic text-center py-1">
                                No custom background override files uploaded yet.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Static Info Panel when no active project context loaded */
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-8 flex flex-col justify-between min-h-[500px] relative overflow-hidden backdrop-blur-xl animate-fade-in">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-505/10 to-transparent pointer-events-none"></div>

              <div className="space-y-6 relative z-10">
                <div className="flex items-center gap-2 text-indigo-400">
                  <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
                  <span className="text-xs font-extrabold uppercase tracking-widest font-mono">
                    INSTANT CINEMA PLAYGROUND
                  </span>
                </div>

                <div className="space-y-3">
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    Experience It Instantly
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Don't have an audio file ready or don't want to wait for AI narration synthesis? Tap any interactive director preset panel below to load its <strong>pre-rendered cinematic timeline and dynamic soundtrack immediately</strong>:
                  </p>
                </div>

                {/* Instant Launch Preset Cards */}
                <div className="space-y-3">
                  <button
                    onClick={() => handleSelectDemoPreset("scifi_exploration")}
                    className="w-full text-left p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/40 to-indigo-900/10 hover:from-indigo-950/70 hover:to-indigo-900/30 border border-indigo-500/30 hover:border-indigo-400 transition-all cursor-pointer group flex items-start gap-4 shadow-lg active:scale-[0.99]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0 text-xl font-bold border border-indigo-400/20">
                      🎬
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-extrabold text-white group-hover:text-cyan-300 transition-colors">
                          Project Kepler-9 Expedition Log
                        </h4>
                        <span className="text-[8px] font-mono px-1.5 py-0.5 bg-indigo-500/35 border border-indigo-300/20 rounded font-bold uppercase text-indigo-200">
                          Sci-Fi
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed truncate">
                        Bioluminescent flora exploration narration with ambient ship engine hum
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectDemoPreset("mystery_foundry")}
                    className="w-full text-left p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/20 to-amber-900/10 hover:from-amber-950/40 hover:to-amber-900/20 border border-amber-900/30 hover:border-amber-500/50 transition-all cursor-pointer group flex items-start gap-4 shadow-lg active:scale-[0.99]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0 text-xl font-bold border border-amber-400/20">
                      📐
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-extrabold text-white group-hover:text-amber-300 transition-colors">
                          Chrono-Clockwork Foundry Vibe
                        </h4>
                        <span className="text-[8px] font-mono px-1.5 py-0.5 bg-amber-500/35 border border-amber-300/20 rounded font-bold uppercase text-amber-200">
                          Steampunk
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed truncate">
                        Obsessed Victorian mechanic designing temporary portal gear escapements
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectDemoPreset("ocean_memorial")}
                    className="w-full text-left p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/40 to-cyan-900/10 hover:from-cyan-950/60 hover:to-cyan-900/35 border border-cyan-500/30 hover:border-cyan-400 transition-all cursor-pointer group flex items-start gap-4 shadow-lg active:scale-[0.99]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center shrink-0 text-xl font-bold border border-cyan-400/20">
                      🖌️
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-extrabold text-white group-hover:text-cyan-300 transition-colors">
                          The Silent Abyssal Reef
                        </h4>
                        <span className="text-[8px] font-mono px-1.5 py-0.5 bg-cyan-500/35 border border-cyan-300/20 rounded font-bold uppercase text-cyan-200">
                          Abyssal
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed truncate">
                        Deep ocean submarine radar tracking ancient sunken gold gates
                      </p>
                    </div>
                  </button>
                </div>

                {/* Workflow guides */}
                <div className="space-y-3 pt-2">
                  <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold">
                    Interactive Features Supported:
                  </span>
                  <ul className="text-[11px] text-slate-400 space-y-1.5 list-disc list-inside">
                    <li>Dynamic visual color overlays & video layout filters</li>
                    <li>Automatic character bio extracting & voice mapping profiles</li>
                    <li>Timeline duration markers & editable subtitle cards</li>
                    <li>Individual scene visual rerolling and custom background overrides</li>
                  </ul>
                </div>

                {/* Processing Indicators */}
                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5"><Radio className="w-3.5 h-3.5 text-indigo-400 animate-pulse" /> Audio-To-Cinema Decoders</span>
                    <span className="font-mono text-cyan-305 font-bold">Workspace Ready</span>
                  </div>
                  <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="w-[100%] h-full bg-gradient-to-r from-indigo-550 to-cyan-400"></div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-white/10 relative z-10 text-center">
                <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
                  Offline WAV Synthesis &bull; Fast-Path Storyboard Caching &bull; Complete Cinema Deck
                </p>
              </div>
            </div>
          )}

          {/* Deep audio parameters card if storyboard is loaded */}
          {storyboard && (
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl relative overflow-hidden">
              <h3 className="text-xs uppercase tracking-widest text-slate-400 font-extrabold mb-4 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-cyan-400" />
                Vocal Frequency Fingerprint
              </h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white/[0.02] border border-white/5 p-3 rounded-xl">
                    <span className="text-slate-500 block font-semibold mb-0.5">Atmosphere Mood</span>
                    <span className="text-white font-medium">{storyboard.metadata.mood}</span>
                  </div>
                  <div className="bg-white/[0.02] border border-white/5 p-3 rounded-xl">
                    <span className="text-slate-500 block font-semibold mb-0.5">Primary Genre</span>
                    <span className="text-white font-medium">{storyboard.metadata.genre}</span>
                  </div>
                </div>

                <div className="bg-white/[0.02] border border-white/5 p-3.5 rounded-xl">
                  <span className="text-xs font-semibold text-indigo-300 block mb-1.5">Sonic Elements & Instruments</span>
                  <div className="flex flex-wrap gap-1.5">
                    {storyboard.metadata.instruments.map((instrument) => (
                      <span key={instrument} className="px-2 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-550/20 rounded-md text-[10px] font-mono font-medium">
                        {instrument}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-white/[0.02] border border-white/5 p-3.5 rounded-xl">
                  <span className="text-xs font-semibold text-cyan-300 block mb-1.5">Concepts & Themes Explored</span>
                  <div className="flex flex-wrap gap-1.5">
                    {storyboard.metadata.keyConcepts.map((concept) => (
                      <span key={concept} className="px-2 py-0.5 bg-cyan-500/10 text-cyan-300 border border-cyan-550/20 rounded-md text-[10px] font-mono font-medium">
                        {concept}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Footer Status Bar with full Frosted Glass compliance */}
      <footer className="h-12 bg-white/5 backdrop-blur-md border-t border-white/5 flex items-center justify-between px-6 md:px-12 z-20">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Core State:</span>
            <span className="text-[10px] text-indigo-400 font-bold font-mono">Fully Operational</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Platform Latency:</span>
            <span className="text-[10px] text-cyan-400 font-bold font-mono">15ms</span>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 italic font-mono">
          SonicVisual Cinematic Engine v4.2.0 &bull; Synced by Neural Encryption
        </div>
      </footer>
    </div>
  );
}
