import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SoundParams, WaveType } from '../types';

// Safety check for API Key
const API_KEY = process.env.API_KEY || '';
const genAI = new GoogleGenAI({ apiKey: API_KEY });

const paramsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    frequency: { type: Type.NUMBER, description: "Base frequency in Hz. Low (100-300) for deep voices, High (600-1200) for cute/small voices." },
    waveType: { type: Type.STRING, enum: ["square", "sawtooth", "triangle", "sine"], description: "The waveform shape." },
    attack: { type: Type.NUMBER, description: "Attack time in seconds (0.001 to 0.5)." },
    decay: { type: Type.NUMBER, description: "Decay time in seconds (0.01 to 0.5)." },
    sustain: { type: Type.NUMBER, description: "Sustain level (0.0 to 1.0)." },
    release: { type: Type.NUMBER, description: "Release time in seconds (0.01 to 0.5)." },
    pitchJump: { type: Type.NUMBER, description: "Frequency slide in Hz. Negative for downward slide, positive for upward." },
    pitchVariance: { type: Type.NUMBER, description: "Randomness of pitch in Hz (0-200). Higher values sound more erratic/crazy." },
    speed: { type: Type.NUMBER, description: "Speed of speech (gap between blips) in ms (50-300)." },
    vibratoDepth: { type: Type.NUMBER, description: "Vibrato depth in Hz (0-100)." },
    vibratoSpeed: { type: Type.NUMBER, description: "Vibrato speed in Hz (0-20)." },
  },
  required: ["frequency", "waveType", "attack", "decay", "sustain", "release", "pitchJump", "pitchVariance", "speed", "vibratoDepth", "vibratoSpeed"]
};

export const generateParamsFromDescription = async (description: string): Promise<SoundParams | null> => {
  if (!API_KEY) {
    console.error("API Key is missing");
    return null;
  }

  try {
    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Create 8-bit synthesizer parameters for a character voice described as: "${description}". Return JSON only.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: paramsSchema,
        systemInstruction: "You are an expert sound designer specializing in retro 8-bit audio (NES/Gameboy style). Your task is to generate synthesizer parameters to create character dialogue sound effects (blips/bleeps) based on a user's description. The user may provide the description in Traditional Chinese or English. Interpret the emotional or physical characteristics (e.g., 'huge angry robot', 'tiny fairy') and translate them into appropriate synthesis parameters."
      }
    });

    const text = response.text;
    if (!text) return null;

    const data = JSON.parse(text);
    
    // Validate/Cast data to ensure it matches our types
    return {
      frequency: Number(data.frequency),
      waveType: data.waveType as WaveType,
      attack: Number(data.attack),
      decay: Number(data.decay),
      sustain: Number(data.sustain),
      release: Number(data.release),
      pitchJump: Number(data.pitchJump),
      pitchVariance: Number(data.pitchVariance),
      speed: Number(data.speed),
      vibratoDepth: Number(data.vibratoDepth),
      vibratoSpeed: Number(data.vibratoSpeed),
    };

  } catch (error) {
    console.error("Error generating parameters:", error);
    return null;
  }
};