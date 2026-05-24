import express from "express";
import path from "express"; // we will use Node path
import nodePath from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 50MB limit to handle uploaded base64 audio
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy initializer for Google Gemini SDK
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is missing. Please add it to Secrets/Settings inside Google AI Studio.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. Health & Config endpoint
app.get("/api/health", (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY;
  res.json({ status: "ok", geminiKeyConfigured: hasKey });
});

// Schema helper for storyboard response format
const storyboardResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    metadata: {
      type: Type.OBJECT,
      properties: {
        mood: { type: Type.STRING },
        genre: { type: Type.STRING },
        vibe: { type: Type.STRING },
        instruments: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        keyConcepts: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
      required: ["mood", "genre", "vibe", "instruments", "keyConcepts"]
    },
    cast: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          description: { type: Type.STRING },
          voice: { type: Type.STRING },
          appearance: { type: Type.STRING },
          background: { type: Type.STRING }
        },
        required: ["name", "role", "description", "voice", "appearance", "background"]
      }
    },
    scenes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          start: { type: Type.NUMBER },
          end: { type: Type.NUMBER },
          subtitle: { type: Type.STRING },
          visualPrompt: {
            type: Type.STRING,
            description: "Detailed rendering prompt for creating an image for this scene to match the spoken words. Specify high-contrast artistic details."
          },
          castFocus: { type: Type.STRING },
          actionDetails: { type: Type.STRING },
          visualMetadata: {
            type: Type.OBJECT,
            properties: {
              colorPalette: { type: Type.STRING },
              cameraMovement: { type: Type.STRING },
              specialEffects: { type: Type.STRING }
            },
            required: ["colorPalette", "cameraMovement", "specialEffects"]
          }
        },
        required: ["id", "start", "end", "subtitle", "visualPrompt", "castFocus", "actionDetails", "visualMetadata"]
      }
    }
  },
  required: ["title", "description", "metadata", "cast", "scenes"]
};

// 2. Endpoint: Analyze uploaded Audio file
app.post("/api/analyze-audio", async (req, res) => {
  try {
    const ai = getGeminiClient();
    const { audioData, mimeType, fileName } = req.body;

    if (!audioData || !mimeType) {
      return res.status(400).json({ error: "Missing audioData (base64) or mimeType" });
    }

    const audioPart = {
      inlineData: {
        mimeType: mimeType,
        data: audioData,
      },
    };

    const textPart = {
      text: `Analyse the uploaded audio file and convert it into a complete multi-scene video storyboard.
      Make sure to trace each and every single detail mentioned in the audio (implicit sounds, voices, topics discussed, atmosphere) and translate it into:
      1. A descriptive overall Title and Description.
      2. Comprehensive Dynamic Metadata (mood, genre, key concepts, sounds/instruments).
      3. Cast analysis: Auto-fetch details about the characters or speakers present or spoken about. Mention their Role, Appearance, Voice profile, and Vibe. 
      4. Split the sound timeline into individual Storyboard Scenes with precise start/end timestamps (seconds).
         For each scene:
         - Provide a matching Subtitle representing the speech or transcript during that segment.
         - Generate a precise Visual Prompt for generating an image (capture details of the cast, setting, and colors specified).
         - Detail the exact active visual metadata (vibe, active cast, color palette, camera movement, FX details).
         
      Respond strictly with a single JSON block according to the requested schema. Ensure timestamps do not overlap and sequentially cover the audio.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [audioPart, textPart],
      config: {
        responseMimeType: "application/json",
        responseSchema: storyboardResponseSchema,
      },
    });

    const parsedJson = JSON.parse(response.text || "{}");
    res.json(parsedJson);

  } catch (error: any) {
    console.error("Audio analysis failed:", error);
    res.status(500).json({ error: error.message || "Failed to analyze audio." });
  }
});

// 3. Endpoint: AI Audio Synthesis (TTS) + Storyboard Generation
// This creates a custom audio file speaking a narration matching a user's prompt idea,
// and then builds a synchronized storyboard. Incredible dual-engine pipeline!
app.post("/api/synth-vlog", async (req, res) => {
  try {
    const ai = getGeminiClient();
    const { idea, voiceName = "Kore" } = req.body;

    if (!idea) {
      return res.status(400).json({ error: "Narrative idea is required" });
    }

    // Step A: Generate a compelling script, cast details, and storyboard timelines
    const scriptSetupPrompt = `Create a fully structured video storyboard and script based on the following concept idea: "${idea}"
    The script should be a readable narration suitable for spoken audio (approx 100-150 words, around 30-45 seconds duration).
    And auto-create an associated Cast of characters or speakers, metadata, and sequential scenes.
    Provide the output strictly in the requested JSON format. Ensure subtitles represent the spoken narration for each scene.`;

    const storyboardResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: scriptSetupPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: storyboardResponseSchema,
      },
    });

    const storyboard = JSON.parse(storyboardResponse.text || "{}");

    // Concatenate all subtitles to create a continuous fluid script for TTS narration
    const fullScript = storyboard.scenes.map((s: any) => s.subtitle).join(" ");

    // Step B: Synthesize the Continuous Narration into a High-Quality Audio file
    const ttsResponse = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Narrate the following scene-by-scene script clearly and professionally: ${fullScript}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("Failed to synthesize TTS voice audio track");
    }

    // Integrate the synthesized audio back into the response
    res.json({
      storyboard: storyboard,
      audioBase64: base64Audio,
      mimeType: "audio/wav"
    });

  } catch (error: any) {
    console.error("Narrative synthesis failed:", error);
    res.status(500).json({ error: error.message || "Narrative synthesis failed." });
  }
});

// 4. Endpoint: Generate AI visual scene image (base64) using Imagen
// Fits "AI-generated visuals" requirement
app.post("/api/generate-image", async (req, res) => {
  try {
    const ai = getGeminiClient();
    const { prompt, style = "cinematic" } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Visual prompt is required" });
    }

    const STYLE_PROMPTS: Record<string, string> = {
      cinematic: "16:9 cinematic shot, highly-fleshed details, vivid dramatic cinematic color grading, gorgeous blockbuster lighting, cinematic lens flare, shallow depth of field, blockbuster movie aesthetic",
      minimalist: "minimalist vector art, clean flat shapes, pastel studio colors, modern abstract vector style, clear lines, high contrast design, smooth flat representation",
      abstract: "surreal abstract expressionism, floating glowing fluid organic waves, dreamy mystical colors, magical atmosphere, beautiful vaporous light, symbolic concept art",
      cyberpunk: "cyberpunk futuristic synthwave scene, cyberpunk neon glow, dark urban high-tech background, electric purple and cyan laser highlights, digital matrix grids, retro-futuristic aesthetic",
      watercolor: "delicate watercolor fine art painting, soft washed pigments bleeding, textured canvas paper, handdrawn ink contours, artistic vintage wash",
      anime: "vintage 1980s anime style, nostalgic cel-shaded animation, hand-drawn warm grain, aesthetic retro colors, warm golden-hour sun flare, anime scenery style"
    };

    const styleSuffix = STYLE_PROMPTS[style] || STYLE_PROMPTS.cinematic;

    // Use gemini-2.5-flash-image for image generation as specified in the skill
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [{ text: `${prompt} -- ${styleSuffix}` }],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9"
        }
      }
    });

    let base64Image = null;
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData?.data) {
          base64Image = part.inlineData.data;
          break;
        }
      }
    }

    if (base64Image) {
      res.json({ base64: base64Image });
    } else {
      // Return a structured message indicating visual placeholder fallback can be used on frontend
      res.status(422).json({ error: "Image part of content was not generated in the payload. Fallback to placeholder." });
    }

  } catch (error: any) {
    console.error("Visual generation failed:", error);
    res.status(500).json({ error: error.message || "Failed to generate visual." });
  }
});

// Setup Vite Dev server / Production Static Assets Router
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = nodePath.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(nodePath.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Audio-to-Video server running on port ${PORT}`);
  });
}

startServer();
