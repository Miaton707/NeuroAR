/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { LobeId } from '../types';
import { LOBES_DATA } from '../data';
import { 
  X, MapPin, Lightbulb, CheckSquare, 
  Brain, HelpCircle, Activity, MessageSquare, 
  Puzzle, Volume2, ShieldCheck, Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CanvaPopUpCardProps {
  lobeId: LobeId | null;
  onClose: () => void;
}

export default function CanvaPopUpCard({ lobeId, onClose }: CanvaPopUpCardProps) {
  if (!lobeId) return null;
  const info = LOBES_DATA[lobeId];

  const [isPlayingVoice, setIsPlayingVoice] = useState<boolean>(false);

  const handleToggleVoice = () => {
    if ('speechSynthesis' in window) {
      if (isPlayingVoice) {
        window.speechSynthesis.cancel();
        setIsPlayingVoice(false);
      } else {
        window.speechSynthesis.cancel();
        
        // Assemble clean spoken details
        const textToSpeak = `${info.name} lobe. Active in: ${info.tagline}. Located in the ${info.location}. Main functions include: ${info.mainFunctions.join(', ')}. Fun fact: ${info.funFact}`;
        
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = 0.95; // Clear natural speed
        utterance.pitch = 1.05;
        
        utterance.onend = () => setIsPlayingVoice(false);
        utterance.onerror = () => setIsPlayingVoice(false);
        
        setIsPlayingVoice(true);
        window.speechSynthesis.speak(utterance);
      }
    }
  };

  // Turn voice off when closed or switched
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [lobeId]);

  // Helper matching specific illustrative visual icons for functions
  const getFunctionIcon = (func: string) => {
    const fLower = func.toLowerCase();
    if (fLower.includes('thinking') || fLower.includes('solving')) return <Puzzle className="w-5 h-5 text-indigo-500" />;
    if (fLower.includes('movement') || fLower.includes('controlling')) return <Activity className="w-5 h-5 text-emerald-500" />;
    if (fLower.includes('speech') || fLower.includes('voice') || fLower.includes('hearing')) return <MessageSquare className="w-5 h-5 text-amber-500" />;
    if (fLower.includes('personality') || fLower.includes('emotion')) return <Heart className="w-5 h-5 text-rose-500" />;
    if (fLower.includes('memory') || fLower.includes('retrieving')) return <Brain className="w-5 h-5 text-cyan-400" />;
    if (fLower.includes('vision') || fLower.includes('recognizing')) return <HelpCircle className="w-5 h-5 text-purple-500" />;
    return <CheckSquare className="w-5 h-5 text-blue-500" />;
  };

  // Theme configuration details based on lobe specifications
  const getThemeStyles = (id: LobeId) => {
    switch(id) {
      case 'frontal':
        return {
          headerBg: 'bg-indigo-950/40 border-purple-500/30 text-purple-300',
          badgeBg: 'bg-purple-500/10 text-purple-300 border-purple-500/20',
          ringColor: 'ring-purple-400',
          textColor: 'text-purple-405',
          iconColor: 'text-purple-300',
          gradientBg: 'from-purple-500 to-indigo-600',
          accentBorder: 'border-purple-500/30',
          bulletHeaderBg: 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
        };
      case 'temporal':
        return {
          headerBg: 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300',
          badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
          ringColor: 'ring-emerald-400',
          textColor: 'text-emerald-405',
          iconColor: 'text-emerald-300',
          gradientBg: 'from-emerald-500 to-green-600',
          accentBorder: 'border-emerald-500/30',
          bulletHeaderBg: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
        };
      case 'parietal':
        return {
          headerBg: 'bg-blue-950/40 border-blue-500/30 text-blue-300',
          badgeBg: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
          ringColor: 'ring-blue-400',
          textColor: 'text-blue-405',
          iconColor: 'text-blue-300',
          gradientBg: 'from-blue-500 to-sky-600',
          accentBorder: 'border-blue-500/30',
          bulletHeaderBg: 'bg-blue-500/10 text-blue-300 border border-blue-500/20'
        };
      case 'occipital':
        return {
          headerBg: 'bg-orange-950/40 border-orange-500/30 text-orange-300',
          badgeBg: 'bg-orange-500/10 text-orange-300 border-orange-500/20',
          ringColor: 'ring-orange-400',
          textColor: 'text-orange-405',
          iconColor: 'text-orange-300',
          gradientBg: 'from-orange-500 to-amber-600',
          accentBorder: 'border-orange-500/30',
          bulletHeaderBg: 'bg-orange-500/10 text-orange-300 border border-orange-500/20'
        };
    }
  };

  const theme = getThemeStyles(lobeId);

  return (
    <AnimatePresence>
      <div 
        id="canva-popup-overlay"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          id={`canva-modal-card-${lobeId}`}
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="relative w-full max-w-2xl bg-[#0A0A0C]/95 text-slate-100 rounded-3xl overflow-hidden shadow-[0_24px_50px_-12px_rgba(0,0,0,0.8)] border border-white/10 max-h-[90vh] flex flex-col font-sans"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Theme block bar */}
          <div className="absolute top-4 right-4 z-10">
            <button
              id="canva-card-close-btn"
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition duration-200 cursor-pointer"
            >
              <X className="w-5 h-5 pointer-events-none" />
            </button>
          </div>

          <div className="p-6 md:p-8 overflow-y-auto flex-1">
            {/* Split top layout: branding metadata vs. brain avatar representation */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-white/5 pb-6 mb-6">
              <div className="flex-1 space-y-3">
                <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase border ${theme.badgeBg}`}>
                  {info.tagline}
                </span>
                <h2 id="canva-card-title-heading" className="text-4xl md:text-5xl font-bold tracking-tight text-white uppercase font-serif">
                  {info.name}
                </h2>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                    <MapPin className={`w-4 h-4 ${theme.textColor}`} />
                    <span>
                      <strong>Location:</strong> {info.location}
                    </span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleVoice();
                    }}
                    className={`px-3 py-1.5 rounded-full border text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                      isPlayingVoice
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.35)] animate-pulse'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${isPlayingVoice ? 'animate-bounce text-blue-400' : ''}`} />
                    <span>{isPlayingVoice ? 'Speaking Card...' : 'Speak Card'}</span>
                  </button>
                </div>
              </div>

              {/* Graphical illustration matching Canva rounded outline render */}
              <div className="relative flex-shrink-0 self-center md:self-auto">
                <div className={`w-28 h-28 rounded-full flex items-center justify-center border-4 bg-black shadow-md ${theme.accentBorder}`}>
                  <div className={`p-4 rounded-full bg-gradient-to-tr ${theme.gradientBg} text-white shadow-inner flex items-center justify-center transform hover:scale-105 transition duration-300`}>
                    <Brain className="w-14 h-14" />
                  </div>
                </div>
                {/* Small themed floating badge */}
                <div className={`absolute -bottom-2 -right-2 p-1.5 rounded-full bg-[#0A0A0C] border shadow-sm ${theme.accentBorder}`}>
                  <ShieldCheck className={`w-5 h-5 ${theme.textColor}`} />
                </div>
              </div>
            </div>

            {/* Content modular grid blocks */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left col: MAIN FUNCTIONS (7 columns) */}
              <div className="md:col-span-7 flex flex-col h-full bg-black/30 p-5 rounded-2xl border border-white/5 shadow-sm">
                <div className="mb-4">
                  <span className={`inline-block px-4 py-1.5 rounded-full font-extrabold tracking-wider text-xs uppercase ${theme.bulletHeaderBg}`}>
                    MAIN FUNCTIONS
                  </span>
                </div>
                <ul className="flex-1 space-y-4">
                  {info.mainFunctions.map((fn, idx) => (
                    <li key={idx} className="flex items-start gap-4 text-slate-300 text-sm font-medium leading-relaxed">
                      <div className="mt-0.5 flex-shrink-0 p-1 bg-white/5 border border-white/5 rounded-lg">
                        {getFunctionIcon(fn)}
                      </div>
                      <span>{fn}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right col: FUN FACT & EXAMPLES (5 columns) */}
              <div className="md:col-span-5 flex flex-col gap-6">
                {/* Block 1: FUN FACT */}
                <div className="bg-amber-500/5 border border-amber-500/20 p-5 rounded-2xl flex flex-col gap-2.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-amber-500/10 rounded-lg">
                      <Lightbulb className="w-5 h-5 text-amber-400 animate-pulse" />
                    </div>
                    <span className="font-extrabold tracking-wider text-xs uppercase text-amber-300">
                      FUN FACT
                    </span>
                  </div>
                  <p className="text-slate-300 text-xs font-semibold leading-relaxed">
                    {info.funFact}
                  </p>
                </div>

                {/* Block 2: EXAMPLES */}
                <div className="bg-white/5 border border-white/5 p-5 rounded-2xl flex flex-col gap-3">
                  <div>
                    <span className="inline-block px-3 py-1 bg-white/10 rounded-lg text-slate-300 font-extrabold tracking-wider text-[10px] uppercase">
                      EXAMPLE
                    </span>
                    <h4 className="mt-1.5 text-xs text-slate-400 font-bold uppercase">
                      Used when :
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {info.examples.map((ex, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 bg-black/40 py-2 px-3 border border-white/5 rounded-xl shadow-xs">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: info.accentColor }} />
                        <span className="text-slate-300 text-xs font-bold leading-none">{ex}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card footer pill brand */}
          <div className="border-t border-white/5 bg-[#08080A]/80 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[10px]">
              <Brain className="w-4 h-4 text-slate-500" />
              <span>COGNITIVE BRAIN MAPPER</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-300 font-sans font-bold text-xs shadow-[0_0_10px_rgba(59,130,246,0.15)]">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span>NeuroAR</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
