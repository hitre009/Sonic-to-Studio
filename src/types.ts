export interface CastMember {
  name: string;
  role: string;
  description: string;
  voice: string;
  appearance: string;
  background: string;
  detailsUrl?: string;
}

export interface VisualMetadata {
  colorPalette: string;
  cameraMovement: string;
  specialEffects: string;
}

export interface StoryboardScene {
  id: number;
  start: number; // in seconds
  end: number; // in seconds
  subtitle: string;
  visualPrompt: string;
  castFocus: string;
  actionDetails: string;
  visualMetadata: VisualMetadata;
  imageUrl?: string; // Cache the generated AI image here
}

export interface AudioMetadata {
  mood: string;
  genre: string;
  vibe: string;
  instruments: string[];
  keyConcepts: string[];
}

export interface StoryboardData {
  title: string;
  description: string;
  metadata: AudioMetadata;
  cast: CastMember[];
  scenes: StoryboardScene[];
  audioUrl?: string; // The URL of the processed audio file
}

export interface PlaybackState {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  activeSceneIndex: number;
  volume: number;
}
