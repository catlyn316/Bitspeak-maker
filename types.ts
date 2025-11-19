export enum WaveType {
  SQUARE = 'square',
  SAWTOOTH = 'sawtooth',
  TRIANGLE = 'triangle',
  SINE = 'sine',
}

export interface SoundParams {
  // Base Sound
  frequency: number; // 50 to 2000 Hz
  waveType: WaveType;
  
  // Envelope
  attack: number; // 0.001 to 0.5 sec
  decay: number; // 0.01 to 0.5 sec
  sustain: number; // 0 to 1 (volume level)
  release: number; // 0.01 to 0.5 sec
  
  // Character nuances
  pitchJump: number; // -500 to 500 Hz (frequency slide)
  pitchVariance: number; // 0 to 200 Hz (randomness per blip)
  speed: number; // 50 to 300 ms (gap between blips)
  vibratoDepth: number; // 0 to 100 Hz
  vibratoSpeed: number; // 0 to 20 Hz
}

export interface Preset {
  name: string;
  params: SoundParams;
  description: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  name: string;
  params: SoundParams;
  source: 'AI' | 'MANUAL';
}