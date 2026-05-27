/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Brain, Sparkles, Sliders, Volume2, VolumeX, Eye, HelpCircle, 
  MapPin, Send, Zap, Activity, Navigation, RotateCcw,
  BookOpen, Compass, Layers, Info, CheckCircle2, AlertCircle, X,
  LogOut, Award, Play, ArrowRight, Maximize2, Minimize2
} from 'lucide-react';
import { LobeId, ChatMessage, Pathway } from './types';
import { LOBES_DATA, INITIAL_PATHWAYS } from './data';
import BrainCanvas from './components/BrainCanvas';
import CanvaPopUpCard from './components/CanvaPopUpCard';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Navigation and active modes
  const [arMode, setArMode] = useState<boolean>(false);
  const [cameraAccess, setCameraAccess] = useState<boolean>(false);
  const [isArPlaced, setIsArPlaced] = useState<boolean>(false);

  // Flow controls
  const [flowState, setFlowState] = useState<'welcome' | 'sandbox' | 'exit'>('welcome');

  // Camera presets and full-screen focus views
  const [cameraPreset, setCameraPreset] = useState<{ x: number; y: number } | null>(null);
  const [isFocusScreen, setIsFocusScreen] = useState<boolean>(false);

  // Diagnostic session metrics 
  const [visitedLobes, setVisitedLobes] = useState<string[]>([]);
  const [questionsCount, setQuestionsCount] = useState<number>(0);
  const [voicePlaysCount, setVoicePlaysCount] = useState<number>(0);

  // 3D Viewer states
  const [activeLobeId, setActiveLobeId] = useState<LobeId | null>(null);
  const [exploded, setExploded] = useState<boolean>(false);
  const [modelScale, setModelScale] = useState<number>(1.0);
  const [viewDistance, setViewDistance] = useState<number>(1.2); // Meters from brain

  // Interactive Neural Pathways
  const [pathways, setPathways] = useState<Pathway[]>(INITIAL_PATHWAYS);
  
  // Auditory settings
  const [isMuted, setIsMuted] = useState<boolean>(false);
  
  // Modal lightbox
  const [showCanvaCardId, setShowCanvaCardId] = useState<LobeId | null>(null);

  // UNIMAS School Project info overlay
  const [showProjectInfo, setShowProjectInfo] = useState<boolean>(false);

  // Cognitive Coaching chatbot
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'gemini',
      text: "Welcome to **NeuroAR**! I am your AI Cognitive Coach. Type any activity or mental task (e.g., *'taking a math quiz'*, *'catching a flying football'*, or *'playing a musical video game'*) to discover which lobes and synaptic pathways ignite inside your neural layers!",
    }
  ]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // Scroll anchor for chat bot messages
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isAiLoading]);

  // Spatial Audio speech synthesis handler
  const speakLobeText = (lobeId: LobeId) => {
    if (isMuted) return;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Mute ongoing speech
      setVoicePlaysCount(prev => prev + 1);

      const info = LOBES_DATA[lobeId];
      const audioSpeechText = `${info.name}, positioned at the ${info.location}. It is characterized as ${info.tagline}. Key capabilities include ${info.mainFunctions.slice(0, 3).join(', ')}. Fun fact: ${info.funFact}`;

      // Calculate spatial loudness compensation based on virtual distance mapping (1/d squared attenuation simulation)
      // Volume scales from 1.0 (at 0.1m) down to 0.0 (at 3.0m+)
      const volume = Math.max(0, Math.min(1, 1 - (viewDistance / 3.0)));

      if (volume > 0.02) {
        const utterance = new SpeechSynthesisUtterance(audioSpeechText);
        utterance.volume = volume;
        
        // Try selecting standard friendly system voice if available
        const voices = window.speechSynthesis.getVoices();
        const idealVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Natural')) || voices[0];
        if (idealVoice) {
          utterance.voice = idealVoice;
        }

        window.speechSynthesis.speak(utterance);
      }
    }
  };

  // Re-emit speech on viewing distance changes to calibrate real-time spatial simulation!
  useEffect(() => {
    if (activeLobeId && !isMuted) {
      speakLobeText(activeLobeId);
    }
  }, [viewDistance, activeLobeId]);

  // General selection handler clicked from 3D projected markers or physical mesh raycast
  const handleSelectLobe = (lobeId: LobeId) => {
    setActiveLobeId(lobeId);
    setShowCanvaCardId(lobeId); // Open Canva infographic card modal immediately
    speakLobeText(lobeId);

    if (!visitedLobes.includes(lobeId)) {
      setVisitedLobes(prev => [...prev, lobeId]);
    }

    // Briefly pulse relevant pathways in visualizers
    const updated = pathways.map(p => {
      if (p.fromLobe === lobeId || p.toLobe === lobeId) {
        return { ...p, active: true };
      }
      return p;
    });
    setPathways(updated);
  };

  // Switch pathway toggle state manually in the side HUD cabinet
  const handleTogglePathway = (pathId: string) => {
    setPathways(prev => prev.map(p => p.id === pathId ? { ...p, active: !p.active } : p));
  };

  // Reset standard explorations
  const handleResetExploration = () => {
    setActiveLobeId(null);
    setExploded(false);
    setModelScale(1.0);
    setViewDistance(1.2);
    setPathways(INITIAL_PATHWAYS);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Chat request sender connecting to Gemini backend or accurate local mapping fallback
  const handleSendChatMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || isAiLoading) return;

    const userText = chatInput;
    setChatInput('');
    setQuestionsCount(prev => prev + 1);

    // Push User message
    const userMsgId = 'user-' + Date.now();
    setChatMessages(prev => [...prev, {
      id: userMsgId,
      sender: 'user',
      text: userText,
    }]);

    setIsAiLoading(true);

    try {
      const res = await fetch('/api/analyze-cognitive-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: userText }),
      });

      if (!res.ok) {
        throw new Error('API server returned error status');
      }

      const data = await res.json();

      // Deconstruct response mappings to activate lobes and pathways in 3D scene!
      if (data.activeLobes && data.activeLobes.length > 0) {
        setActiveLobeId(data.activeLobes[0]); // Pick dominant
      }

      if (data.activePathways) {
        setPathways(prev => prev.map(p => ({
          ...p,
          active: data.activePathways.includes(p.id)
        })));
      }

      // Add Gemini response text and link highlights
      setChatMessages(prev => [...prev, {
        id: 'gemini-' + Date.now(),
        sender: 'gemini',
        text: data.markdownText,
        activeLobes: data.activeLobes,
        activePathways: data.activePathways
      }]);

    } catch (err) {
      console.error('Chat error:', err);
      setChatMessages(prev => [...prev, {
        id: 'error-' + Date.now(),
        sender: 'gemini',
        text: "🚨 **Error: Neuroscience engine connection timed out.** Please verify your server process, check the development configurations, and retry.",
      }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Spatial volume computations for visual feedback circles
  const spatialVolumeDb = Math.max(0, Math.round((1 - (viewDistance / 3.0)) * 100));

  return (
    <div className="w-full min-h-screen bg-[#050506] text-[#E0E0E0] flex flex-col antialiased font-sans select-none">
      {/* Immersive Flow State Manager Routing System */}
      {flowState === 'welcome' && (
        <div className="w-full min-h-screen bg-[#050506] text-[#E0E0E0] flex flex-col justify-between p-6 antialiased relative overflow-hidden select-none font-sans">
          {/* Stellar cosmic background grid */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(28,27,51,0.25)_0%,_rgba(5,5,6,1)_85%)] z-0 pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] z-0 pointer-events-none" />

          {/* Minimal Centered Content body */}
          <div className="z-10 w-full max-w-2xl mx-auto my-auto py-12 flex flex-col items-center justify-center text-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-6xl md:text-8xl font-extrabold tracking-tight text-white leading-none font-serif">
                Neuro<span className="italic font-light text-blue-500">AR</span>
              </h1>
              <p className="text-sm md:text-base text-slate-400 tracking-wider font-mono uppercase">
                3D Spatial Cognitive & Brain Visualizer
              </p>
            </div>

            <div className="flex justify-center w-full max-w-sm pt-4 mx-auto">
              <button
                onClick={() => setFlowState('sandbox')}
                className="w-full px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-750 hover:from-blue-500 hover:to-indigo-550 text-white font-bold text-sm uppercase tracking-wider shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] group animate-pulse"
              >
                <span>Start Simulation</span>
                <Play className="w-4 h-4 fill-white pointer-events-none" />
              </button>
            </div>
          </div>


        </div>
      )}



      {flowState === 'exit' && (
        <div className="w-full min-h-screen bg-[#050506] text-[#E0E0E0] flex flex-col justify-between p-6 antialiased relative overflow-hidden select-none font-sans">
          {/* Background grids */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(28,27,51,0.25)_0%,_rgba(5,5,6,1)_85%)] z-0 pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] z-0 pointer-events-none" />

          {/* Header decoration */}
          <div className="z-10 flex justify-between items-center w-full max-w-4xl mx-auto border-b border-white/5 pb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[10px] font-mono tracking-widest text-[#A0A0B0] uppercase">System Outcome Assessment</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500 uppercase">SUBJECT B-9921-X</span>
          </div>

          {/* Content body */}
          <div className="z-10 w-full max-w-4xl mx-auto my-auto py-8 space-y-8 text-left">
            {/* Main Title Banner */}
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto text-blue-400">
                <Award className="w-8 h-8 font-extrabold" />
              </div>
              <h2 className="text-3xl md:text-5xl font-black uppercase text-white font-serif tracking-tight mt-3">
                Session Evaluation Log
              </h2>
              <p className="text-xs text-slate-400 max-w-lg mx-auto">
                Diagnostic performance report compiled for Faculty of Cognitive Science & Human Development, Universiti Malaysia Sarawak.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch font-sans">
              {/* Left Box: Diagnostic gauges */}
              <div className="md:col-span-7 bg-[#09090C]/90 border border-white/10 p-6 rounded-2xl shadow-2xl space-y-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#9090A0] font-mono mb-4">MAPPED METRICS SUMMARY</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/[0.03] space-y-1">
                      <span className="text-[9px] font-mono uppercase text-slate-500">Lobes Evaluated</span>
                      <div className="text-2xl font-bold text-white font-mono flex items-baseline gap-1">
                        {visitedLobes.length} <span className="text-xs text-slate-500">/ 4</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/[0.03] space-y-1">
                      <span className="text-[9px] font-mono uppercase text-slate-500">Pathways Active</span>
                      <div className="text-2xl font-bold text-white font-mono flex items-baseline gap-1">
                        {pathways.filter(p => p.active).length} <span className="text-xs text-slate-500">/ {INITIAL_PATHWAYS.length}</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/[0.03] space-y-1">
                      <span className="text-[9px] font-mono uppercase text-slate-500">Gemini Prompts</span>
                      <div className="text-2xl font-bold text-blue-300 font-mono">
                        {questionsCount} <span className="text-xs text-[#707080]">Solved</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/[0.03] space-y-1">
                      <span className="text-[9px] font-mono uppercase text-slate-500">Audio Synthesizer Plays</span>
                      <div className="text-2xl font-bold text-purple-300 font-mono">
                        {voicePlaysCount} <span className="text-xs text-[#707080]">Emits</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dynamic Feedback Card */}
                {(() => {
                  const explorerRank = visitedLobes.length >= 4 
                    ? { title: "Neuro-Pioneer Grade A", desc: "Expert integration! You solved the full cognitive spectrum.", color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5" }
                    : visitedLobes.length >= 2 
                    ? { title: "Cognitive Analyst Grade B", desc: "Solid interaction! Finish checking all lobes to lock full academic credits.", color: "text-blue-300 border-blue-500/20 bg-blue-500/5" }
                    : { title: "Specification Apprentice Grade C", desc: "Initial scan mapped. Spend more time tapping lobes & asking AI Coach questions to master the VR interface.", color: "text-yellow-400 border-yellow-500/20 bg-yellow-500/5" };

                  return (
                    <div className={`p-4 rounded-xl border space-y-1.5 ${explorerRank.color}`}>
                      <div className="text-xs font-bold uppercase tracking-wider font-mono">Rank: {explorerRank.title}</div>
                      <p className="text-[11px] leading-relaxed opacity-90">{explorerRank.desc}</p>
                    </div>
                  );
                })()}
              </div>

              {/* Right Box: Checklist of lobes explored */}
              <div className="md:col-span-5 bg-[#09090C]/90 border border-white/10 p-6 rounded-2xl shadow-2xl flex flex-col justify-between">
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#E0E0E0] font-mono border-b border-white/10 pb-2.5">
                    ANATOMICAL DETECTOR
                  </h3>

                  <div className="space-y-2">
                    {[
                      { id: 'frontal', name: 'Frontal Lobe' },
                      { id: 'temporal', name: 'Temporal Lobe' },
                      { id: 'parietal', name: 'Parietal Lobe' },
                      { id: 'occipital', name: 'Occipital Lobe' }
                    ].map((lobe) => {
                      const explored = visitedLobes.includes(lobe.id);
                      return (
                        <div key={lobe.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/[0.04] text-left">
                          <span className="text-xs font-semibold text-white">{lobe.name}</span>
                          {explored ? (
                            <span className="flex items-center gap-1 text-[9px] uppercase font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400 font-mono" /> Mapped
                            </span>
                          ) : (
                            <span className="text-[9px] uppercase font-bold text-slate-500 bg-black/40 border border-white/5 px-2 py-0.5 rounded font-mono">
                              Pending
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Controls */}
                <div className="space-y-2 pt-6">
                  <button
                    onClick={() => setFlowState('sandbox')}
                    className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#E0E0E0] text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Continue Sandbox</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      // Reset and restart sandbox directly
                      handleResetExploration();
                      setVisitedLobes([]);
                      setQuestionsCount(0);
                      setVoicePlaysCount(0);
                      setFlowState('sandbox');
                    }}
                    className="w-full py-2.5 rounded-xl bg-blue-900/10 hover:bg-blue-900/20 border border-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-blue-400" />
                    <span>Restart Lab Cycle</span>
                  </button>

                  <button
                    onClick={() => {
                      // Reset exploration and return to welcome!
                      handleResetExploration();
                      setVisitedLobes([]);
                      setQuestionsCount(0);
                      setVoicePlaysCount(0);
                      setFlowState('welcome');
                    }}
                    className="w-full py-2.5 rounded-xl bg-red-950/40 hover:bg-red-950/60 border border-red-500/30 hover:border-red-500/50 text-red-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-400" />
                    <span>Exit Application</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="z-10 w-full max-w-4xl mx-auto border-t border-white/5 pt-4 text-center text-[10px] text-slate-550 font-mono">
            NeuroAR Simulator G01 Session Summary • Universiti Malaysia Sarawak © 2026
          </div>
        </div>
      )}

      {flowState === 'sandbox' && (
        <>
          {/* Universal navigation/header board */}
          <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#0A0A0C] backdrop-blur-md sticky top-0 z-40">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Brain className="w-4 h-4 text-white animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 id="app-branded-title" className="text-xl font-serif tracking-tight text-white leading-none">
                    Neuro<span className="italic font-light opacity-80">AR</span>
                  </h1>
                  <span className="text-[9px] bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded text-blue-300 font-mono tracking-widest leading-none">
                    SLAM-3D
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation Mode Indicator/Labels matching layout mock */}
            <nav className="hidden lg:flex gap-8 text-sm font-semibold uppercase tracking-[0.2em] opacity-65">
              <span className="text-blue-400 cursor-default">Visualization</span>
              <span className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer" onClick={() => setShowProjectInfo(true)}>Diagnostics</span>
              <span className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer" onClick={() => setExploded(prev => !prev)}>Simulation</span>
              <span className="text-slate-500 cursor-default">Database</span>
            </nav>

            {/* Academic alignment metadata controls with design tags */}
            <div className="flex items-center gap-4">
              <div className="hidden md:block text-right">
                <div className="text-[9px] uppercase tracking-widest opacity-40 font-mono">Subject</div>
                <div className="text-xs font-mono text-blue-300 font-extrabold">B-9921-X</div>
              </div>

              <div className="h-4 w-px bg-white/10 hidden md:block"></div>

              <button
                id="mute-sound-trigger"
                onClick={() => {
                  const prev = isMuted;
                  setIsMuted(!prev);
                  if (!prev && activeLobeId) {
                    speakLobeText(activeLobeId);
                  } else if (prev) {
                    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  }
                }}
                className={`p-2 rounded-lg border transition-all duration-200 cursor-pointer ${
                  !isMuted 
                    ? 'bg-blue-600/10 border-blue-500 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.3)]' 
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
                title={isMuted ? "Enable spatial audio explanations (Voice synthesis)" : "Mute audio synthesis"}
              >
                {isMuted ? <VolumeX className="w-4 h-4 pointer-events-none" /> : <Volume2 className="w-4 h-4 pointer-events-none animate-pulse" />}
              </button>

              <button
                id="kmk-unimas-info-toggle"
                onClick={() => setShowProjectInfo(!showProjectInfo)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-bold font-sans uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  showProjectInfo
                    ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 border-blue-500 text-white shadow-lg'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Info className="w-3.5 h-3.5 pointer-events-none" />
                <span className="hidden sm:inline">Project Info</span>
              </button>

              {/* Conspicuous Complete Session button */}
              <button
                id="btn-trigger-exit-simulation"
                onClick={() => setFlowState('exit')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 hover:border-red-500 bg-red-500/10 hover:bg-red-500 text-white font-sans text-[10px] font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer shadow-md shadow-red-500/5 animate-pulse"
              >
                <LogOut className="w-3.5 h-3.5 pointer-events-none" />
                <span>Complete Session</span>
              </button>
            </div>
          </header>


      {/* Main dashboard content grids */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT CABIN PANEL: Exploded & Spatial Controls (Cols 3) */}
        <section className="lg:col-span-3 flex flex-col gap-6 order-2 lg:order-1">
          {/* Module 1: Explore settings */}
          <div className="p-5 rounded-2xl bg-[#08080A]/90 border border-white/5 hover:border-white/10 transition-all duration-300 backdrop-blur-sm space-y-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3">
              <Sliders className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">SYSTEM CONTROLS</h2>
            </div>

            {/* Mode selection HUD */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">WORKSPACE MODE</label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-black/40 border border-white/5">
                <button
                  id="tab-mode-object"
                  onClick={() => {
                    setArMode(false);
                    setIsArPlaced(false);
                  }}
                  className={`py-1.5 rounded text-[11px] font-bold tracking-tight cursor-pointer transition-all duration-205 ${
                    !arMode 
                      ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  3D View
                </button>
                <button
                  id="tab-mode-ar"
                  onClick={() => {
                    setArMode(true);
                    setCameraAccess(true);
                  }}
                  className={`py-1.5 rounded text-[11px] font-bold tracking-tight cursor-pointer transition-all duration-205 ${
                    arMode 
                      ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  AR Placement
                </button>
              </div>
            </div>

            {/* Camera feed permissions control widget */}
            {arMode && (
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-2">
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-blue-400">CAMERA SOURCE CONNECTION</span>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-300">Device Video Feed</span>
                  <input
                    id="ar-camera-toggle"
                    type="checkbox"
                    checked={cameraAccess}
                    onChange={(e) => setCameraAccess(e.target.checked)}
                    className="w-4 h-4 text-blue-600 accent-blue-500 bg-slate-850 rounded border-slate-700 cursor-pointer"
                  />
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">
                  If blocked, an aesthetic high-resolution virtual laboratory space is simulated instead.
                </p>
              </div>
            )}

            {/* Exploded View Control */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">LAYERS SEPARATION</label>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${exploded ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-black/40 text-slate-500 border border-white/5'}`}>
                  {exploded ? 'EXPLODED' : 'SOLID'}
                </span>
              </div>
              
              <button
                id="explode-view-toggle-btn"
                onClick={() => setExploded(!exploded)}
                className={`w-full py-2.5 rounded-xl border font-sans font-bold text-xs flex items-center justify-center gap-2 transition duration-200 cursor-pointer ${
                  exploded
                    ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20 glow-blue'
                    : 'bg-black/40 border-white/10 text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4 pointer-events-none" />
                <span>{exploded ? 'Collapse Shell' : 'Explode Anatomical Lobes'}</span>
              </button>
            </div>

            {/* Spatial Audio Attenuator Module */}
            <div className="space-y-3 bg-black/40 p-3.5 border border-white/5 rounded-xl">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-slate-400 flex items-center gap-1.5 uppercase">
                  <Volume2 className="w-3.5 h-3.5 text-blue-400" /> Spatial Proximity
                </span>
                <span className="text-[10px] font-mono text-blue-400 font-bold">{viewDistance.toFixed(1)}m</span>
              </div>
              
              {/* Proximity Slider */}
              <input
                id="spatial-distance-attenuator"
                type="range"
                min="0.2"
                max="3.0"
                step="0.1"
                value={viewDistance}
                onChange={(e) => setViewDistance(parseFloat(e.target.value))}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />

              <div className="flex items-center justify-between border-t border-white/5 pt-2 text-[10px] font-mono text-slate-500">
                <span>Leaning close</span>
                <span>Stepping back</span>
              </div>

              {/* Dynamic DB indicator and Soundwave animation */}
              <div className="flex items-center justify-between bg-black/60 px-3 py-2 border border-white/5 rounded-lg mt-2 font-mono text-[10px] text-slate-400">
                <span>Acoustic Volume:</span>
                <div className="flex items-center gap-2 font-bold text-blue-400">
                  <span>{isMuted ? 'MUTED' : `${spatialVolumeDb}%`}</span>
                  {!isMuted && spatialVolumeDb > 0 && (
                    <div className="flex gap-0.5 items-end h-3">
                      <span className="w-0.5 bg-blue-500 animate-pulse" style={{ height: `${Math.min(12, spatialVolumeDb * 0.12)}px`, animationDelay: '0.1s' }} />
                      <span className="w-0.5 bg-blue-400 animate-pulse" style={{ height: `${Math.min(12, spatialVolumeDb * 0.08)}px`, animationDelay: '0.3s' }} />
                      <span className="w-0.5 bg-blue-500 animate-pulse" style={{ height: `${Math.min(12, spatialVolumeDb * 0.15)}px`, animationDelay: '0.5s' }} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Reset Stage controls */}
            <button
              id="reset-stages-trigger"
              onClick={handleResetExploration}
              className="w-full py-2 bg-black/40 hover:bg-white/5 border border-white/5 rounded-xl text-slate-400 hover:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition duration-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 pointer-events-none" />
              <span>Clear Selections</span>
            </button>
          </div>

          {/* Module 2: Active Selected Lobe Infographic Panel Fallback */}
          {activeLobeId ? (
            <motion.div
              id="selected-quickinfo-card"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-2xl bg-[#08080A]/95 text-[#E0E0E0] border border-white/10 flex flex-col gap-3.5 shadow-xl shadow-black"
            >
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">ACTIVE SELECTION DETAILS</span>
                <h3 className="text-xl font-bold uppercase text-white tracking-tight flex items-center gap-2 mt-0.5 font-serif">
                  <span className="w-3 h-3 rounded-full shadow-inner animate-ping" style={{ backgroundColor: LOBES_DATA[activeLobeId].accentColor }} />
                  {LOBES_DATA[activeLobeId].name}
                </h3>
                <p className="text-xs text-blue-300 font-mono italic mt-1 bg-white/5 py-1 px-2 border border-white/5 rounded inline-block">
                  "{LOBES_DATA[activeLobeId].tagline}"
                </p>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed font-sans font-medium space-y-1.5">
                <div className="flex gap-1.5 items-center">
                  <MapPin className="w-3.5 h-3.5 text-blue-400" />
                  <span><strong>Location:</strong> {LOBES_DATA[activeLobeId].location}</span>
                </div>
                <p className="border-t border-white/5 pt-2">
                  {LOBES_DATA[activeLobeId].funFact}
                </p>
              </div>

              <button
                id="open-canva-lightcard-trigger"
                onClick={() => setShowCanvaCardId(activeLobeId)}
                className="w-full mt-1.5 py-2.5 rounded-xl text-white font-sans font-bold text-xs flex items-center justify-center gap-1.5 transition duration-250 cursor-pointer shadow-md shadow-blue-600/10 hover:shadow-lg hover:shadow-blue-500/25"
                style={{ backgroundColor: LOBES_DATA[activeLobeId].accentColor }}
              >
                <BookOpen className="w-4 h-4 pointer-events-none" />
                <span>View Full Canva Card</span>
              </button>
            </motion.div>
          ) : (
            <div className="p-5 rounded-2xl border border-white/5 bg-black/10 text-center flex flex-col items-center justify-center py-8">
              <Compass className="w-8 h-8 text-blue-500/30 animate-pulse mb-2.5" />
              <p className="text-slate-400 text-xs font-semibold max-w-xs font-sans leading-relaxed">
                Click floating pin labels or tap directly on the 3D model lobes to explore and play!
              </p>
            </div>
          )}
        </section>

        {/* CENTER PANEL: Interactive 3D Orbit View Window (Cols 5) */}
        <section className="lg:col-span-5 flex flex-col gap-4 order-1 lg:order-2 h-[450px] lg:h-auto min-h-[400px]">
          <div className="relative flex-1 w-full flex flex-col min-h-0 bg-[radial-gradient(circle_at_center,_#1C1B33_0%,_#050506_85%)] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
            {/* Visual background grids */}
            <div className="absolute top-4 left-4 z-20 flex flex-col gap-1 pointer-events-none font-mono">
              <span className="text-[10px] font-bold text-slate-400 font-mono">NEURAL COGNITIVE LAB</span>
              <span className="text-[9px] text-[#A0A0B0]/60 leading-none">GRID RESOLUTION: 0.12m SLAM</span>
            </div>

            {/* Quick calibration settings */}
            <div className="absolute top-4 right-4 z-20 flex gap-2 pointer-events-auto">
              <button
                id="toggle-model-exploded-floating"
                onClick={() => setExploded(!exploded)}
                className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold font-sans uppercase transition-all duration-150 cursor-pointer ${
                  exploded 
                    ? 'bg-blue-600 border-blue-500 text-white shadow-md glow-blue' 
                    : 'bg-[#0A0A0C]/80 border-white/10 text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {exploded ? "COLLAPSE" : "EXPLODE"}
              </button>

              <button
                id="toggle-fullscreen-focus-mode"
                onClick={() => setIsFocusScreen(true)}
                className="px-3 py-1.5 bg-[#0A0A0C]/80 border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 rounded-lg text-[10px] font-bold font-sans uppercase transition-all duration-150 cursor-pointer flex items-center gap-1.5"
                title="Open full front screen presentation"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Front Screen Focus</span>
              </button>
            </div>

            {/* Main WebGL canvas */}
            <div className="flex-1 w-full min-h-0 z-0">
              <BrainCanvas
                activeLobeId={activeLobeId}
                exploded={exploded}
                activePathwayIds={pathways.filter((p) => p.active).map((p) => p.id)}
                onSelectLobe={handleSelectLobe}
                arMode={arMode}
                cameraAccess={cameraAccess}
                scale={modelScale}
                viewDistance={viewDistance}
                onArPlaced={() => setIsArPlaced(true)}
                isArPlaced={isArPlaced}
                cameraAnglePreset={cameraPreset}
              />
            </div>

            {/* Floating Camera Presets dock */}
            {!arMode && (
              <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 p-1 bg-black/75 border border-white/10 rounded-xl backdrop-blur-md">
                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase px-1.5">Preset:</span>
                <button
                  onClick={() => setCameraPreset({ x: 0, y: 0 })}
                  className="px-2 py-1 text-[9px] font-mono font-bold text-blue-400 hover:text-white bg-white/5 rounded transition-colors uppercase border border-white/5"
                  title="Anatomical Front Screen View"
                >
                  Front
                </button>
                <button
                  onClick={() => setCameraPreset({ x: 0, y: -Math.PI / 2 })}
                  className="px-2 py-1 text-[9px] font-mono font-bold text-slate-300 hover:text-white hover:bg-white/5 rounded transition-colors uppercase border border-transparent hover:border-white/5"
                >
                  Side
                </button>
                <button
                  onClick={() => setCameraPreset({ x: Math.PI / 2.2, y: 0 })}
                  className="px-2 py-1 text-[9px] font-mono font-bold text-slate-300 hover:text-white hover:bg-white/5 rounded transition-colors uppercase border border-transparent hover:border-white/5"
                >
                  Top
                </button>
                <button
                  onClick={() => setCameraPreset({ x: 0.2, y: -0.7 })}
                  className="px-2 py-1 text-[9px] font-mono font-bold text-slate-400 hover:text-white hover:bg-white/5 rounded transition-colors uppercase border border-transparent hover:border-white/5"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Floating state indicators at baseline of browser stage */}
            {arMode && (
              <div className="absolute bottom-4 inset-x-4 z-20 flex items-center justify-between border border-white/10 bg-[#0A0A0C]/90 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs text-slate-400 pointer-events-auto">
                <div className="flex items-center gap-1.5 font-mono text-[10px]">
                  <span className={`w-2.5 h-2.5 rounded-full ${isArPlaced ? 'bg-emerald-500 shadow-[0_0_8px_#10B981]' : 'w-2 h-2 bg-amber-500 shadow-[0_0_8px_#F59E0B] animate-ping'}`} />
                  <span>{isArPlaced ? 'SLAM: LOCKED' : 'SLAM: INITIALIZING'}</span>
                </div>
                {isArPlaced && (
                  <button
                    id="ar-placement-reset"
                    onClick={() => setIsArPlaced(false)}
                    className="px-2.5 py-1 text-[10px] font-extrabold tracking-tight bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded cursor-pointer transition"
                  >
                    Reposition Anchor
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Pathways & AI Coaching chatbot (Cols 4) */}
        <section className="lg:col-span-4 flex flex-col gap-6 order-3">
          {/* Module 1: Pathway Ignition controls */}
          <div className="p-5 rounded-2xl bg-[#08080A]/90 border border-white/5 hover:border-white/10 transition-all duration-300 backdrop-blur-sm space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-white">SYNAPTIC PATHWAYS</h2>
              </div>
              <span className="text-[9px] px-1.5 py-0.5 rounded border border-blue-500/20 text-blue-300 font-mono font-bold bg-blue-500/10">
                {pathways.filter(p => p.active).length} ACTIVE
              </span>
            </div>

            <div className="space-y-2.5">
              {pathways.map((p) => {
                const isSelected = p.active;
                return (
                  <button
                    id={`pathway-card-${p.id}`}
                    key={p.id}
                    onClick={() => handleTogglePathway(p.id)}
                    className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-white/5 text-white border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.15)] glow-blue'
                        : 'bg-black/20 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className="mt-0.5 flex-shrink-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center"
                        style={{ borderColor: isSelected ? p.color : undefined }}
                      >
                        {isSelected && (
                          <span
                            className="w-1.5 h-1.5 rounded-full animate-pulse shadow-xs"
                            style={{ backgroundColor: p.color, boxShadow: `0 0 6px ${p.color}` }}
                          />
                        )}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold leading-none mb-1 text-[#E0E0E0]">{p.name}</h4>
                      <p className="text-[10px] text-slate-500 leading-normal">{p.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Module 2: Gemini Cognitive Coaching */}
          <div className="flex-1 p-5 rounded-2xl bg-[#08080A]/90 border border-white/15 flex flex-col h-[400px] lg:h-auto min-h-[320px] shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-2 border-b border-white/5 pb-3 mb-3">
              <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">AI COGNITIVE COACH</h2>
            </div>

            {/* Chatbot conversation list */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs font-sans min-h-0 flex flex-col mb-4 bg-black/40 p-3 rounded-xl border border-white/5 h-[220px]">
              {chatMessages.map((msg) => (
                <div key={msg.id} className={`flex flex-col gap-1 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  {/* Sender title */}
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-[#707080] px-1">
                    {msg.sender === 'user' ? 'UNDERGRADUATE STUDENT' : 'GEMINI SCIENCE COACH'}
                  </span>
                  
                  {/* Text card bubble bubble-body */}
                  <div className={`px-3.5 py-2.5 rounded-2xl max-w-[90%] leading-relaxed border transition-all duration-300 ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white border-blue-500/30 rounded-br-none'
                      : 'bg-white/5 text-[#E0E0E0] border-white/10 rounded-bl-none'
                  }`}>
                    {/* Render basic custom styled mock lists easily */}
                    {msg.text.split('\n\n').map((paragraph, idx) => {
                      if (paragraph.startsWith('- ') || paragraph.startsWith('1. ') || paragraph.startsWith('* ')) {
                        // Render lists basic items
                        return (
                          <div key={idx} className="my-2 space-y-1">
                            {paragraph.split('\n').map((line, lidx) => (
                              <p key={lidx} className="pl-3.5 border-l-2 border-blue-400/40 mt-1 first:mt-0 text-[11px] leading-relaxed">
                                {line.replace(/^[-1.* ]+/, '')}
                              </p>
                            ))}
                          </div>
                        );
                      }
                      if (paragraph.startsWith('###')) {
                        return (
                          <h4 key={idx} className="font-extrabold text-sm text-white uppercase tracking-tight mt-3 mb-1.5 first:mt-0">
                            {paragraph.replace(/^###+/, '').trim()}
                          </h4>
                        );
                      }
                      return (
                        <p key={idx} className="mt-2 first:mt-0 leading-relaxed font-medium">
                          {paragraph.replace(/\*\*|`/g, '')}
                        </p>
                      );
                    })}

                    {/* Displays list of mapped active lobes from this analysis */}
                    {msg.activeLobes && msg.activeLobes.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-4 pt-2.5 border-t border-white/5">
                        <span className="text-[8px] text-slate-400 font-bold uppercase truncate mr-1 my-auto">Lobes Recruited:</span>
                        {msg.activeLobes.map((lId) => (
                          <span
                            key={lId}
                            onClick={() => handleSelectLobe(lId)}
                            className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-[9px] cursor-pointer transition-all duration-200"
                          >
                            {LOBES_DATA[lId].name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isAiLoading && (
                <div className="flex flex-col items-start gap-1">
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-500 px-1">GEMINI SCIENCE COACH</span>
                  <div className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10 rounded-bl-none flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0.3s' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0.5s' }} />
                    <span className="text-[10px] text-slate-400 font-bold ml-1 font-mono">SYNAPSE COMPUTING...</span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Micro Quick scenarios triggers buttons */}
            <div className="mb-3">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">MAPPED SCENARIOS</span>
              <div className="flex flex-wrap gap-1 mt-1">
                <button
                  id="scenario-sport-soccer"
                  onClick={() => {
                    setChatInput("Calculating angles in dynamic soccer performance");
                    setTimeout(() => handleSendChatMessage(), 100);
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/5 text-[#E0E0E0] font-bold text-[10px] cursor-pointer transition-colors"
                >
                  Soccer Match ⚽
                </button>
                <button
                  id="scenario-study-math"
                  onClick={() => {
                    setChatInput("Solving high-level calculus equations and formulas");
                    setTimeout(() => handleSendChatMessage(), 100);
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/5 text-[#E0E0E0] font-bold text-[10px] cursor-pointer transition-colors"
                >
                  Math Olympiad 🧠
                </button>
                <button
                  id="scenario-talk-frenz"
                  onClick={() => {
                    setChatInput("Listening to language and telling funny stories");
                    setTimeout(() => handleSendChatMessage(), 100);
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/5 text-[#E0E0E0] font-bold text-[10px] cursor-pointer transition-colors"
                >
                  Telling Stories 🗣️
                </button>
              </div>
            </div>

            {/* Input submission cabinet bar */}
            <form onSubmit={handleSendChatMessage} className="flex gap-1.5">
              <input
                id="cognitive-input-field"
                type="text"
                placeholder="Ask about brain processing (e.g. 'coding in react')..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isAiLoading}
                className="flex-1 py-2 px-3 border border-white/10 bg-black/40 text-white focus:outline-none focus:border-blue-500/50 rounded-xl text-xs placeholder:text-slate-600 disabled:opacity-50"
              />
              <button
                id="send-chat-message-trigger"
                type="submit"
                disabled={isAiLoading || !chatInput.trim()}
                className="p-2 border border-blue-500/30 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-50 transition duration-200 cursor-pointer flex-shrink-0"
              >
                <Send className="w-4 h-4 pointer-events-none" />
              </button>
            </form>
          </div>
        </section>

      </main>

      {/* Lightbox full-size popups infographic cards */}
      <CanvaPopUpCard
        lobeId={showCanvaCardId}
        onClose={() => setShowCanvaCardId(null)}
      />

      {/* Full-Screen Focus Mode Presentation Layer ("Front Screen" View) */}
      <AnimatePresence>
        {isFocusScreen && (
          <motion.div
            id="fullscreen-focus-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#050506] flex flex-col p-6 font-sans overflow-hidden select-none"
          >
            {/* Ambient Background Glows */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(28,27,51,0.3)_0%,_rgba(5,5,6,1)_90%)] z-0 pointer-events-none" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:50px_50px] z-0 pointer-events-none" />

            {/* Header Cabinet */}
            <div className="relative z-10 flex justify-between items-center border-b border-white/5 pb-4 mb-4">
              <div className="text-left">
                <span className="text-blue-400 font-mono text-[9px] font-bold tracking-widest uppercase block mb-0.5 animate-pulse">
                  NEUROAR SYSTEM SPEC • PHASE 2 CORE PRESENTATION
                </span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-white font-serif uppercase tracking-tight">
                  Neural Core 3D Focus Screen
                </h2>
              </div>

              <button
                onClick={() => setIsFocusScreen(false)}
                className="px-4 py-2 bg-red-950/40 hover:bg-red-950/70 border border-red-500/30 hover:border-red-500/50 rounded-xl text-red-200 text-xs font-bold flex items-center gap-1.5 transition duration-200 cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Exit Focus View</span>
              </button>
            </div>

            {/* Interactive Workshop Area */}
            <div className="relative flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 h-full items-stretch z-10">
              {/* Left Column: Massive 3D Stage (Cols 8) */}
              <div className="lg:col-span-8 flex flex-col relative bg-[#09090C]/60 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                {/* Visual grid reference marks */}
                <div className="absolute top-4 left-4 z-20 pointer-events-none font-mono text-[9px] text-[#A0A0B0]/60 space-y-0.5">
                  <div>STAGE COORDINATES: CENTER SECURE</div>
                  <div>SLAM SEED STATUS: PASSIVE RESOLVER</div>
                </div>

                <div className="absolute top-4 right-4 z-20 flex gap-2 pointer-events-auto">
                  <button
                    onClick={() => setExploded(!exploded)}
                    className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold font-sans uppercase transition-all duration-150 cursor-pointer ${
                      exploded 
                        ? 'bg-blue-600 border-blue-500 text-white shadow-md glow-blue' 
                        : 'bg-[#0A0A0C]/85 border-white/10 text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {exploded ? "COLLAPSE MODEL" : "EXPLODE LAYERED MODEL"}
                  </button>
                </div>

                {/* Focus 3D Canvas */}
                <div className="flex-1 w-full min-h-0 z-0">
                  <BrainCanvas
                    activeLobeId={activeLobeId}
                    exploded={exploded}
                    activePathwayIds={pathways.filter((p) => p.active).map((p) => p.id)}
                    onSelectLobe={handleSelectLobe}
                    arMode={false}
                    cameraAccess={false}
                    scale={modelScale * 1.3}
                    viewDistance={viewDistance}
                    cameraAnglePreset={cameraPreset}
                  />
                </div>

                {/* Floating View Presets Toolbar */}
                <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 p-2 bg-black/80 border border-white/10 rounded-2xl backdrop-blur-md pointer-events-auto">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase px-2">View Angles:</span>
                    <button
                      onClick={() => setCameraPreset({ x: 0, y: 0 })}
                      className="px-3.5 py-1.5 text-[10px] font-mono font-extrabold bg-blue-600/20 border border-blue-500 text-blue-300 hover:text-white hover:bg-blue-600/35 rounded-xl transition-all cursor-pointer uppercase"
                      title="Direct Front Screen View"
                    >
                      Anatomical Front Screen
                    </button>
                    <button
                      onClick={() => setCameraPreset({ x: 0, y: -Math.PI / 2 })}
                      className="px-3.5 py-1.5 text-[10px] font-mono font-semibold text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all cursor-pointer uppercase border border-transparent hover:border-white/5"
                    >
                      Lateral (Side)
                    </button>
                    <button
                      onClick={() => setCameraPreset({ x: Math.PI / 2.2, y: 0 })}
                      className="px-3.5 py-1.5 text-[10px] font-mono font-semibold text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all cursor-pointer uppercase border border-transparent hover:border-white/5"
                    >
                      Superior (Top)
                    </button>
                    <button
                      onClick={() => setCameraPreset({ x: 0.2, y: -0.7 })}
                      className="px-3.5 py-1.5 text-[10px] font-mono font-semibold text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all cursor-pointer uppercase border border-transparent hover:border-white/5"
                    >
                      Reset Vista
                    </button>
                  </div>
                  <div className="text-[9px] font-mono text-slate-600 pr-2 pointer-events-none uppercase">
                    Drag the mouse or touch to inspect live gyri
                  </div>
                </div>
              </div>

              {/* Right Column: Active Diagnostics cabinet (Cols 4) */}
              <div className="lg:col-span-4 flex flex-col gap-4 text-left min-h-0 h-full overflow-y-auto">
                <div className="p-5 rounded-2xl bg-[#08080A]/95 border border-white/5 space-y-3 shadow-xl">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300 font-mono flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-blue-400" /> PRESENTATION UTILITIES
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Designed for projecting brain models onto class projection boards or large lecture displays. Undergraduates can view clean segmentation mappings and instantly sound anatomical explanations aloud.
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-center pt-1">
                    <div className="p-2 border border-white/5 bg-black/40 rounded-xl">
                      <span className="block text-[9px] font-mono text-slate-500 uppercase">Interactive Log</span>
                      <span className="text-sm font-extrabold text-blue-400 font-mono">{visitedLobes.length}/4 Lobes</span>
                    </div>
                    <div className="p-2 border border-white/5 bg-black/40 rounded-xl">
                      <span className="block text-[9px] font-mono text-slate-500 uppercase">Scale Factor</span>
                      <span className="text-sm font-extrabold text-blue-400 font-mono">1.3x Zoomed</span>
                    </div>
                  </div>
                </div>

                {/* Diagnostic Details Layer */}
                {activeLobeId ? (
                  <div className="p-5 rounded-2xl bg-[#08080A]/95 border border-blue-500/10 text-[#E0E0E0] flex flex-col gap-3.5 shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">MAPPED ANATOMICAL REGION</span>
                      <h3 className="text-xl font-bold uppercase text-white tracking-tight flex items-center gap-2 mt-0.5 font-serif">
                        <span className="w-3 h-3 rounded-full animate-ping" style={{ backgroundColor: LOBES_DATA[activeLobeId].accentColor }} />
                        {LOBES_DATA[activeLobeId].name} Lobe
                      </h3>
                      <p className="text-xs text-blue-300 font-mono italic mt-1 bg-white/5 py-1 px-2 border border-white/5 rounded inline-block">
                        "{LOBES_DATA[activeLobeId].tagline}"
                      </p>
                    </div>

                    <div className="text-xs text-slate-300 leading-relaxed space-y-2.5 font-sans font-medium">
                      <div className="flex gap-1.5 items-center">
                        <MapPin className="w-3.5 h-3.5 text-blue-400" />
                        <span><strong>Position:</strong> {LOBES_DATA[activeLobeId].location}</span>
                      </div>
                      <p className="border-t border-white/5 pt-2">
                        {LOBES_DATA[activeLobeId].funFact}
                      </p>
                    </div>

                    <button
                      onClick={() => setShowCanvaCardId(activeLobeId)}
                      className="w-full mt-2 py-3 rounded-xl text-white font-sans font-bold text-xs flex items-center justify-center gap-1.5 transition duration-250 cursor-pointer shadow-md hover:scale-[1.01]"
                      style={{ backgroundColor: LOBES_DATA[activeLobeId].accentColor }}
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>View Full Canva Infographic</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl border border-white/5 bg-black/10 text-center flex-1 flex flex-col items-center justify-center py-12">
                    <Compass className="w-8 h-8 text-blue-500/20 animate-pulse mb-3" />
                    <p className="text-slate-400 text-xs font-semibold max-w-xs leading-relaxed">
                      Tap floating labels on the 3D grid or click direct lobe centers to sync anatomical infographics here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Group student proposal metadata modal overlay */}
      <AnimatePresence>
        {showProjectInfo && (
          <div
            id="academic-project-overlay"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
            onClick={() => setShowProjectInfo(false)}
          >
            <motion.div
              id="academic-proposal-card"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="w-full max-w-lg bg-[#0A0A0C]/95 border border-white/10 text-[#E0E0E0] rounded-2xl overflow-hidden shadow-2xl p-6 font-sans relative backdrop-blur-lg animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                id="academic-info-close"
                onClick={() => setShowProjectInfo(false)}
                className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
               >
                <X className="w-5 h-5 pointer-events-none" />
              </button>

              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full flex items-center justify-center">
                  <Brain className="w-8 h-8 pointer-events-none" />
                </div>
                
                <div>
                  <span className="text-[10px] text-blue-400 font-semibold uppercase tracking-widest font-mono">NEUROAR SYSTEM PLATFORM</span>
                  <h3 className="text-xl font-bold text-white uppercase mt-0.5 font-serif">3D Visualizer Specifications</h3>
                  <p className="text-slate-400 text-xs">Real-Time Anatomical Rendering Engine</p>
                </div>

                <div className="w-full border-t border-white/5 pt-4 space-y-3.5 text-left text-xs bg-black/40 p-4 rounded-xl border border-white/5">
                  <p className="text-slate-200 leading-relaxed font-semibold">
                    Interactive 3D virtual sandbox designed for studying human brain anatomy, somatic pathways, and neuropsychological feedback mechanisms in real-time.
                  </p>
                  
                  <div className="border-t border-white/5 pt-3">
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">SYSTEM MODULES DETECTED:</span>
                    <ul className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-400">
                      <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> WebGL 3D Brain Mesh</li>
                      <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> Somatic Pathways</li>
                      <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> Speech Synthesizer</li>
                      <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> Spark Sparkles (Synapses)</li>
                      <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> Gemini AI Integration</li>
                    </ul>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-2">
                  <span>Interactive Systems © 2026</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Under-footer standard credits */}
      <footer className="border-t border-white/5 py-5 text-center text-[10px] text-slate-500 font-mono">
        NeuroAR • Phase 1 Interactive Simulation • Built with React, ThreeJS and Gemini AI
      </footer>
        </>
      )}
    </div>
  );
}
