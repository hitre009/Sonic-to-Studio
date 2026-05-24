import { StoryboardData } from "./types";

/**
 * Procedural Waveform Synthesizer
 * Generates an offline playable audio stream file with correct PCM WAV headers,
 * containing a low-frequency sci-fi hum / acoustic clockwork tick/tock / sonar ping.
 */
export function generateSyntheticAudioUrl(theme: "scifi" | "clockwork" | "sonar", durationSeconds: number = 24): string {
  try {
    const sampleRate = 22050; // Low-latency rate
    const numSamples = sampleRate * durationSeconds;
    const buffer = new Float32Array(numSamples);

    if (theme === "scifi") {
      // Create a cinematic space cruiser ambient warp hum with low sweeps
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const lowLfo = Math.sin(2 * Math.PI * 0.05 * t); // 0.05Hz sweep
        const freq = 75 + 15 * lowLfo;
        const subHarmonic = Math.sin(2 * Math.PI * (freq / 2) * t) * 0.5;
        const maincarrier = Math.sin(2 * Math.PI * freq * t + Math.sin(2 * Math.PI * 4 * t) * 0.2);
        const noise = (Math.random() - 0.5) * 0.03; // Gentle space static
        buffer[i] = (maincarrier + subHarmonic + noise) * 0.22;
      }
    } else if (theme === "clockwork") {
      // Acoustic ticking watch beats with hollow chime bells
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Basic rhythmic ticking (1 tick per second)
        const tickCycle = t % 1.0;
        const tickSound = Math.sin(2 * Math.PI * 1400 * tickCycle) * Math.exp(-120 * tickCycle) * 0.4;
        const tockSound = tickCycle > 0.5 
          ? Math.sin(2 * Math.PI * 900 * (tickCycle - 0.5)) * Math.exp(-90 * (tickCycle - 0.5)) * 0.3
          : 0;

        // Ethereal copper metal chime ringing every 6 seconds
        const chimeCycle = t % 6.0;
        const chimeFreq = 523.25; // C5 note
        const chimeBell = Math.sin(2 * Math.PI * chimeFreq * chimeCycle) * Math.exp(-3.5 * chimeCycle) * 0.25;
        
        buffer[i] = tickSound + tockSound + chimeBell;
      }
    } else {
      // Deep sea sonar ping echoes radiating through an abyss
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Sonar ping emits every 4 seconds
        const pingCycle = t % 4.0;
        const pingFreq = 880; // A5 pitch
        const sonarPing = Math.sin(2 * Math.PI * pingFreq * pingCycle) * Math.exp(-4.2 * pingCycle) * 0.35;
        
        // Deep background oceanic rumbles
        const rumble = Math.sin(2 * Math.PI * 45 * t) * 0.15;
        buffer[i] = sonarPing + rumble;
      }
    }

    // Prepare 16-bit Mono PCM WAV buffer
    const wavBuffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(wavBuffer);

    // RIFF Header
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + numSamples * 2, true); // Chunk Size
    view.setUint32(8, 0x57415645, false); // "WAVE"

    // fmt chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // Subchunk1 Size
    view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
    view.setUint16(22, 1, true); // NumChannels (1 = Mono)
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate (sampleRate * numChannels * bitsPerSample/8)
    view.setUint16(32, 2, true); // BlockAlign
    view.setUint16(34, 16, true); // BitsPerSample (16-bit)

    // data chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, numSamples * 2, true); // Subchunk2 Size

    // Write Sample array
    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      let sample = Math.max(-1, Math.min(1, buffer[i]));
      let value = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
      view.setInt16(offset, value, true);
      offset += 2;
    }

    const blob = new Blob([wavBuffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  } catch (err) {
    console.error("Synthesizer error: ", err);
    return "";
  }
}

export const PRESET_STORYBOARDS: Record<string, StoryboardData> = {
  scifi_exploration: {
    title: "Project Kepler-9 Expedition Log",
    description: "Deep-space scientific diary logs charting glowing bioluminescent flora and mineral matrix anomalies on the moon surfaces of Kepler-9.",
    metadata: {
      mood: "Awestruck & Mysterious",
      genre: "Sci-Fi Documentary Soundtrack",
      vibe: "Dark Space Horizon with glowing neon hues",
      instruments: ["Sustained Sub-Bass Pad", "Synthesizer Arps", "Electronic Solar Beams", "Frequency Glitches"],
      keyConcepts: ["Kepler-9 Moon", "Bioluminescent Flora", "Alien Gardens", "Sci-Fi Artifacts"]
    },
    cast: [
      {
        name: "Valeria Vance",
        role: "Expedition Commander",
        description: "Pragmatic, scientific, easily fascinated researcher with decades of outer space experience.",
        voice: "Kore (Soprano / Electronic Vocoded filter)",
        appearance: "Dark lightweight pressure suit, gold plated visor reflections, scientific arm terminal flashing telemetry status.",
        background: "Astro-Biologist leading the research fleet at New Horizons space center."
      },
      {
        name: "L.A.I.K.A. OS",
        role: "Colony mainframe advisor",
        description: "Cold artificial guide tracking pressure vessels and atmospheric gases with zero emotion.",
        voice: "Synthetically modulated drone",
        appearance: "A floating geometric neon prism glowing cyan inside the helm console.",
        background: "Class-7 quantum ship computer guiding navigation routes."
      }
    ],
    scenes: [
      {
        id: 1,
        start: 0,
        end: 6,
        subtitle: "Commander Valeria logging. Atmospheric pressure stable on moon Kepler-9b. Initiating visual locks...",
        visualPrompt: "Close-up of a female astronaut visor reflecting a glowing alien landscape with turquoise planets and deep violet nebulas in space",
        castFocus: "Valeria Vance",
        actionDetails: "Staring out the high-pressure viewport window of Lander-B, watching the landscape.",
        visualMetadata: {
          colorPalette: "Electric turquoise, space crimson, neon violet",
          cameraMovement: "Slow cinematic zoom directly into the visor glass",
          specialEffects: "Glitch solar flares, ambient lens reflections"
        },
        imageUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 2,
        start: 6,
        end: 12,
        subtitle: "The scanner is picking up high concentrated pockets of life. Look at the gardens, glowing in the craters!",
        visualPrompt: "Ethereal alien canyon valley filled with giant glowing bioluminescent mushrooms and spiraling blue plant vines shining on dark soil",
        castFocus: "Bioluminescent Flora",
        actionDetails: "Vines growing exponentially inside subterranean thermal pockets, pulsating softly.",
        visualMetadata: {
          colorPalette: "Neon cyan, pastel pink, charcoal bedrock",
          cameraMovement: "Sweeping horizontal crane shot over the canyon floor",
          specialEffects: "Floating glowing dust pollen particles and heat heatwave haze"
        },
        imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 3,
        start: 12,
        end: 18,
        subtitle: "A geometric relic is centered inside the moss. It emits a hum... synchronized with our mainframe frequency.",
        visualPrompt: "Symmetric futuristic black obsidian monolith floating above a mossy glowing platform in a forest with faint cybernetic pathways",
        castFocus: "The Relic Artifact",
        actionDetails: "Relic hover rotates gently, releasing warm energy ripples that cause nearby flora to flare.",
        visualMetadata: {
          colorPalette: "Deep obsidian black, electric magenta glow",
          cameraMovement: "Tracking camera pushing closer to the monolith center",
          specialEffects: "Cybernetic circuit lines blinking on ground moss"
        },
        imageUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 4,
        start: 18,
        end: 24,
        subtitle: "L.A.I.K.A. warns of incoming orbital solar flares. We must secure specimen containers and retreat to base immediately.",
        visualPrompt: "Heavy sci-fi research vehicle with glowing blue tracks speeding through a misty gorge during an electric solar dawn storm",
        castFocus: "Excursion Vehicle",
        actionDetails: "Driving fast over fractured glass sands, leaving bright light trails behind in the twilight dust storm.",
        visualMetadata: {
          colorPalette: "Desaturated steel blue, blazing solar amber sparks",
          cameraMovement: "Dynamic low-angle chasing tracking shot",
          specialEffects: "Lightning bolts charging down from metallic clouds"
        },
        imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1280&q=80"
      }
    ]
  },
  mystery_foundry: {
    title: "Chrono-Clockwork Foundry Vibe",
    description: "An eccentric engineer explaining his clockwork portal gears and brass chronograph designs within a steam-filled Victorian factory.",
    metadata: {
      mood: "Eccentric & Mechanical",
      genre: "Orchestral Steampunk Soundscape",
      vibe: "Industrial dusty gold rays with rotating copper wheels",
      instruments: ["Brass Horns", "Acoustic Harpsichords", "Spring Releases", "Anvil Impacts"],
      keyConcepts: ["Victorian Gears", "Gravity Chronoscope", "Brass Portal", "Steam Hydraulics"]
    },
    cast: [
      {
        name: "Barnaby Pinch",
        role: "Master Horologist",
        description: "An obsessed, wild-haired engineer in leather aprons and magnifying spectacles.",
        voice: "Puck (Tenor / Fast-paced raspy speech)",
        appearance: "Stained copper aprons, hands smudged with fine graphite gears, three layers of magnifying lenses over his left eye.",
        background: "Disgraced royal architect constructing non-Euclidean timekeeping escapements."
      }
    ],
    scenes: [
      {
        id: 1,
        start: 0,
        end: 8,
        subtitle: "Look at these magnificent escapements! They are not measuring seconds, they are capturing the chronological stream!",
        visualPrompt: "Macro close-up of intricate spinning brass gears, copper cogs, and shiny escapements with golden dust floating in sunshafts",
        castFocus: "Clockwork escapement wheels",
        actionDetails: "Tightly packed gears spinning with mesmerizing precision under oil lanterns.",
        visualMetadata: {
          colorPalette: "Polished copper, dark rustic bronze, golden amber rays",
          cameraMovement: "Hyper macro pan following a tiny rotating gear tooth",
          specialEffects: "Floating brass filings, hot steam vents blowing in backdrop"
        },
        imageUrl: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 2,
        start: 8,
        end: 16,
        subtitle: "Once the mainspring hits maximum tension, the Chronoscope will synchronize with the temporal drift. Behold the balance dial!",
        visualPrompt: "Old clockmaker workbench cluttered with blueprint sketches, copper compasses, mini sandglasses, and glowing electric tubes",
        castFocus: "Barnaby Pinch's workbench",
        actionDetails: "A mechanical sphere on the tabletop begins to peel open its brass metal petals.",
        visualMetadata: {
          colorPalette: "Sepia paper, dark leather, warm candle highlights",
          cameraMovement: "Slow orbital rotate around the glowing chronosphere",
          specialEffects: "Electric discharge arcs jumping, heat steam plumes rising"
        },
        imageUrl: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 3,
        start: 16,
        end: 24,
        subtitle: "It works! The gears are locking, gravity is bending inside the ring! The clockwork portal is responsive!",
        visualPrompt: "Giant Victorian copper ring frame in a brick warehouse filled with steam. The ring interior is a spinning spiral of golden star lines",
        castFocus: "Temporal Portal Gateway",
        actionDetails: "The starry gateway horizon stabilizes, drawing heavy steam and loose gears towards its center gravity pull.",
        visualMetadata: {
          colorPalette: "Industrial dark iron, warm fiery sparks, vortex golden yellow",
          cameraMovement: "Extreme low action angle panning upwards",
          specialEffects: "Glow particle trajectories, spatial warping waves over the ring frame"
        },
        imageUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1280&q=80"
      }
    ]
  },
  ocean_memorial: {
    title: "The Silent Abyssal Reef",
    description: "A deep-ocean exploration report tracking anomalous radar sonar beacons from a sunken ancient golden gate in the Mariana Trench.",
    metadata: {
      mood: "Subdued & Sublime",
      genre: "Abyssal Aquatic Ambient",
      vibe: "Deep marine midnight blue with luminescent sonar beacons",
      instruments: ["Deep Hydrophone Hydro-Swell", "Sonar Acoustic Clangs", "Muted Piano", "Sub-Bass Hum"],
      keyConcepts: ["Sunken Golden Gates", "Mariana Abyssal Trench", "Hydro-Acoustics", "Deep Biota"]
    },
    cast: [
      {
        name: "Dr. Arthur Vance",
        role: "Chief Oceanographer",
        description: "Stoic, soft-spoken investigator holding a deep reverence for the ocean mysteries.",
        voice: "Zephyr (Deep peaceful baritone voice)",
        appearance: "Yellow oceanic thermal jacket, pilot headphones, blue glowing submarine dial displays illuminating his facial profile.",
        background: "Explorer of ancient marine continental shelf shelves and deep rift ruins."
      }
    ],
    scenes: [
      {
        id: 1,
        start: 0,
        end: 8,
        subtitle: "Dr. Arthur reporting. We are hovering at 8,200 meters. The searchlight beams are revealing huge structural walls...",
        visualPrompt: "Deep underwater scene with thick dark blue water. Submarine yellow headlights illuminating massive mossy stone pillars with barnacles",
        castFocus: "Deep Sea Sunken Ruins",
        actionDetails: "Marine snow floating lazily through submarine lights of a glass dive-craft.",
        visualMetadata: {
          colorPalette: "Deep midnight violet, sonar emerald, submarine high-contrast yellow",
          cameraMovement: "Slow static underwater slide drifting forward",
          specialEffects: "Suspended sea dust particulate drift, headlights volume beams"
        },
        imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 2,
        start: 8,
        end: 16,
        subtitle: "Look at the gate... This is gold. Perfectly polished and untouched by ocean corrosion for ten thousand years.",
        visualPrompt: "Gigantic pristine golden double doors covered with mysterious glowing blue geometric engravings on the ocean floor trench bedrock",
        castFocus: "The Orichalcum Gates",
        actionDetails: "Submarine lights glide slowly across highly reflective, pristine solid gold runes which pulsate light.",
        visualMetadata: {
          colorPalette: "Abyssal indigo, radiant warm gold, cyan neon glows",
          cameraMovement: "Hovering crane shot slowly ascending up the giant door line",
          specialEffects: "Refractive water glares, deep-ocean shadow depth layers"
        },
        imageUrl: "https://images.unsplash.com/photo-1551244072-5d12893278ab?auto=format&fit=crop&w=1280&q=80"
      },
      {
        id: 3,
        start: 16,
        end: 24,
        subtitle: "The hydrophones are screaming. Frequency feedback loop stabilized. It is opening from within...",
        visualPrompt: "The golden abyssal gate cracking open revealing a blazing ray of deep cyan celestial energy light expanding through deep water",
        castFocus: "Infinite Ocean Gateway Core",
        actionDetails: "Water swelling vigorously as light pours outwards from the parting doors, pushing sediment.",
        visualMetadata: {
          colorPalette: "Deepest dark marine, luminous cyan energy beams, golden rays",
          cameraMovement: "Cinematic zoom directly into the growing energy crack of light",
          specialEffects: "Turbulent cavitation bubbles, radiant glowing underwater volumetrics"
        },
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1280&q=80"
      }
    ]
  }
};
