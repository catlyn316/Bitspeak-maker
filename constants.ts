import { SoundParams, WaveType, Preset } from './types';

export const DEFAULT_PARAMS: SoundParams = {
  frequency: 440,
  waveType: WaveType.SQUARE,
  attack: 0.01,
  decay: 0.1,
  sustain: 0.3,
  release: 0.1,
  pitchJump: 0,
  pitchVariance: 50,
  speed: 120,
  vibratoDepth: 0,
  vibratoSpeed: 0,
};

export const PRESETS: Preset[] = [
  {
    name: "英雄 (Hero)",
    description: "標準自信的 8-bit 勇者",
    params: {
      ...DEFAULT_PARAMS,
      frequency: 440,
      waveType: WaveType.SQUARE,
      pitchVariance: 30,
      speed: 100,
      decay: 0.1
    }
  },
  {
    name: "反派 (Villain)",
    description: "低沉、緩慢且具威脅性",
    params: {
      ...DEFAULT_PARAMS,
      frequency: 150,
      waveType: WaveType.SAWTOOTH,
      pitchVariance: 10,
      speed: 180,
      pitchJump: -50,
      decay: 0.2
    }
  },
  {
    name: "可愛/精靈 (Cute)",
    description: "高音、快速且活潑",
    params: {
      ...DEFAULT_PARAMS,
      frequency: 880,
      waveType: WaveType.SINE,
      pitchVariance: 150,
      speed: 60,
      attack: 0.01,
      decay: 0.05,
      release: 0.05
    }
  },
  {
    name: "機器人 (Robot)",
    description: "單調且帶金屬感",
    params: {
      ...DEFAULT_PARAMS,
      frequency: 300,
      waveType: WaveType.SQUARE,
      pitchVariance: 0,
      speed: 90,
      vibratoDepth: 20,
      vibratoSpeed: 15
    }
  }
];