/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LobeInfo, Pathway } from './types';

export const LOBES_DATA: Record<string, LobeInfo> = {
  frontal: {
    id: 'frontal',
    name: 'Frontal Lobe',
    tagline: "The Brain's Leader",
    location: 'Front part of the brain',
    color: 'from-purple-500 to-indigo-600',
    accentColor: '#C084FC', // Violet / Purple
    mainFunctions: [
      'Thinking and decision making',
      'Problem solving',
      'Controlling movement',
      'Speech production',
      'Personality and emotions'
    ],
    funFact: 'The frontal lobe helps you plan, focus, and make choices every single day.',
    examples: [
      'Solving math equations',
      'Talking to a friend',
      'Playing active sports'
    ]
  },
  temporal: {
    id: 'temporal',
    name: 'Temporal Lobe',
    tagline: 'The Memory Maestro',
    location: 'Side parts of the brain near the ears',
    color: 'from-emerald-500 to-green-600',
    accentColor: '#4ADE80', // Emerald / Green
    mainFunctions: [
      'Hearing and sound processing',
      'Forming and retrieving memories',
      'Understanding language (Wernicke\'s area)',
      'Recognizing faces and familiar voices'
    ],
    funFact: 'The temporal lobe helps you remember music, voices, and core experiences.',
    examples: [
      'Listening to your favorite songs',
      'Remembering someone\'s name',
      'Watching cinematic videos'
    ]
  },
  parietal: {
    id: 'parietal',
    name: 'Parietal Lobe',
    tagline: 'The Sensory Navigator',
    location: 'Top middle part of the brain',
    color: 'from-blue-500 to-sky-600',
    accentColor: '#60A5FA', // Sky / Blue
    mainFunctions: [
      'Processing touch and temperature',
      'Understanding pain and sensory pressure',
      'Refining spatial awareness',
      'Sustaining hand-eye coordination'
    ],
    funFact: 'This lobe helps your brain understand exactly where your physical body is in space.',
    examples: [
      'Feeling hot or freezing cold',
      'Catching a thrown baseball',
      'Writing longhand notes'
    ]
  },
  occipital: {
    id: 'occipital',
    name: 'Occipital Lobe',
    tagline: 'The Vision Commander',
    location: 'Back part of the brain',
    color: 'from-orange-500 to-amber-600',
    accentColor: '#FA8C16', // Peach / Deep Orange
    mainFunctions: [
      'Vision and high-speed visual processing',
      'Recognizing key colors and shapes',
      'Interpreting environmental movement'
    ],
    funFact: 'Your eyes collect raw light information, but the occipital lobe helps you actually \'see\' and understand it.',
    examples: [
      'Reading classic textbooks',
      'Watching immersive movies',
      'Recognizing physical objects'
    ]
  }
};

export const INITIAL_PATHWAYS: Pathway[] = [
  {
    id: 'sensory-motor',
    name: 'Sensory-Motor Integration',
    description: 'Channels sensory updates from the parietal lobe into fast voluntary planning inside the motor strip.',
    fromLobe: 'parietal',
    toLobe: 'frontal',
    color: '#3B82F6', // Blue
    active: false
  },
  {
    id: 'visual-attention',
    name: 'Dorsal Attention Stream',
    description: 'Allows you to direct visual focus to moving targets, aiding posture and navigation.',
    fromLobe: 'occipital',
    toLobe: 'parietal',
    color: '#F59E0B', // Amber
    active: false
  },
  {
    id: 'memory-consolidation',
    name: 'Prefrontal-Memory Axis',
    description: 'Integrates active working memory focus with deep long-term storage in temporal circuits.',
    fromLobe: 'temporal',
    toLobe: 'frontal',
    color: '#10B981', // Green
    active: false
  },
  {
    id: 'language-comprehension',
    name: 'Linguistic Feedback Corridor',
    description: 'Bridges raw auditory phonemes to parietal syntactic processing and semantic concepts.',
    fromLobe: 'temporal',
    toLobe: 'parietal',
    color: '#8B5CF6', // Purple
    active: false
  },
  {
    id: 'vision-verbal',
    name: 'Ventral Semantic Pathway',
    description: 'Enables quick naming of visual shapes, decoding colors and patterns into lexical language tags.',
    fromLobe: 'occipital',
    toLobe: 'temporal',
    color: '#EC4899', // Pink
    active: false
  }
];
