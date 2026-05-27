/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LobeId = 'frontal' | 'temporal' | 'parietal' | 'occipital';

export interface LobeInfo {
  id: LobeId;
  name: string;
  tagline: string;
  location: string;
  color: string; // Tailwind hex or class color
  accentColor: string; // Hex for 3D model
  mainFunctions: string[];
  funFact: string;
  examples: string[];
}

export interface Pathway {
  id: string;
  name: string;
  description: string;
  fromLobe: LobeId;
  toLobe: LobeId;
  color: string;
  active: boolean;
}

export interface CognitiveAnalysisResponse {
  markdownText: string;
  activeLobes: LobeId[];
  activePathways: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'gemini';
  text: string;
  activeLobes?: LobeId[];
  activePathways?: string[];
  isLoading?: boolean;
}
