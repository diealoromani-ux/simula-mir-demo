import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lightbulb,
  CheckCircle2,
  XCircle,
  BookOpen,
  Compass,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Brain,
} from 'lucide-react';
import {
  QuestionData,
  ClueCategory,
  ClinicalClue,
} from '../types';

export type FloatingNodeType =
  | 'recognition'
  | 'clues'
  | 'distractors'
  | 'algorithm';

interface SurgicalAnalysisPanelProps {
  data: QuestionData;
  activeNode: FloatingNodeType;
  onChangeNode: (node: FloatingNodeType) => void;
  onClose: () => void;
  selectedOption: string | null;
  highlightCluesInVignette: boolean;
  onToggleHighlightClues: () => void;
  activeClueQuote: string | null;
  onSelectClueQuote: (quote: string | null) => void;
  onOpenDiscardModal?: (key: string, text: string) => void;
  onOpenMnemonicModal?: () => void;
}

const CLUE_CATEGORY_META: Record<
  ClueCategory,
  { label: string; badgeClass: string; borderClass: string }
> = {
  pivote_diagnostico: {
    label: 'DATO PIVOTE',
    badgeClass: 'text-emerald-900 bg-emerald-200/70',
    borderClass: 'border-emerald-200 bg-emerald-50/80',
  },
  dato_excluyente: {
    label: 'EXCLUYENTE',
    badgeClass: 'text-sky-900 bg-sky-200/70',
    borderClass: 'border-sky-200 bg-sky-50/80',
  },
  demografia_contexto: {
    label: 'CONTEXTO',
    badgeClass: 'text-amber-900 bg-amber-200/70',
    borderClass: 'border-amber-200 bg-amber-50/80',
  },
  ruido_distractor: {
    label: 'RUIDO / TRAMPA',
    badgeClass: 'text-rose-900 bg-rose-200/70',
    borderClass: 'border-rose-200 bg-rose-50/80',
  },
};

const NODE_PASTEL_HEADER: Record<
  FloatingNodeType,
  { title: string; bg: string; pillActive: string }
> = {
  recognition: {
    title: 'Enfoque y Qué Busca la Pregunta',
    bg: 'bg-sky-100/90 border-sky-200 text-sky-950',
    pillActive: 'bg-sky-200 text-sky-950 border-sky-300',
  },
  clues: {
    title: 'Qué Orienta en el Caso Clínico',
    bg: 'bg-emerald-100/90 border-emerald-200 text-emerald-950',
    pillActive: 'bg-emerald-200 text-emerald-950 border-emerald-300',
  },
  distractors: {
    title: 'Autopsia de Distractores (A–D)',
    bg: 'bg-rose-100/90 border-rose-200 text-rose-950',
    pillActive: 'bg-rose-200 text-rose-950 border-rose-300',
  },
  algorithm: {
    title: 'Algoritmo Mental y Perla MIR',
    bg: 'bg-amber-100/90 border-amber-200 text-amber-950',
    pillActive: 'bg-amber-200 text-amber-950 border-amber-300',
  },
};

interface SlideItem {
  id: string;
  shortLabel: string;
  content: React.ReactNode;
  onActivate?: () => void;
}

const SurgicalAnalysisPanel: React.FC<SurgicalAnalysisPanelProps> = ({
  data,
  activeNode,
  onClose,
  selectedOption,
  highlightCluesInVignette,
  onToggleHighlightClues,
  activeClueQuote,
  onSelectClueQuote,
  onOpenDiscardModal,
  onOpenMnemonicModal,
}) => {
  const { surgicalAnalysis } = data;
  const headerMeta = NODE_PASTEL_HEADER[activeNode];

  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Reiniciar al primer slide cuando cambia la pestaña o el caso
  useEffect(() => {
    setSlideIndex(0);
    setSlideDirection(1);
  }, [activeNode, data.question]);

  // Construir las tarjetas interactivas (slides) según el nodo activo, sin barra de scroll
  const slides: SlideItem[] = [];

  if (activeNode === 'recognition') {
    slides.push(
      {
        id: 'rec-what-it-says',
        shortLabel: '1. Qué dice',
        content: (
          <div className="p-3 rounded-xl bg-sky-50/90 border border-sky-200/80 space-y-1.5">
            <div className="text-[10px] font-bold text-sky-800 uppercase font-ui tracking-wide">
              Tipo de pregunta · {surgicalAnalysis.questionType}
            </div>
            <p className="text-slate-800 leading-relaxed text-xs sm:text-[13px]">
              <strong>Qué dice:</strong> {surgicalAnalysis.whatItSays}
            </p>
          </div>
        ),
      },
      {
        id: 'rec-what-it-seeks',
        shortLabel: '2. Qué busca',
        content: (
          <div className="p-3 rounded-xl bg-violet-50/90 border border-violet-200/80 space-y-1.5">
            <div className="text-[10px] font-bold text-violet-900 uppercase font-ui tracking-wide">
              Qué busca realmente el Tribunal MIR
            </div>
            <p className="text-slate-900 font-medium leading-relaxed text-xs sm:text-[13px]">
              {surgicalAnalysis.whatItSeeks}
            </p>
          </div>
        ),
      },
      {
        id: 'rec-approach',
        shortLabel: '3. Enfoque',
        content: (
          <div className="p-3 rounded-xl bg-emerald-50/90 border border-emerald-200/80 space-y-1.5">
            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-900 uppercase font-ui tracking-wide">
              <Compass className="w-3.5 h-3.5" />
              <span>Cómo se enfoca quirúrgicamente</span>
            </div>
            <p className="text-slate-800 leading-relaxed text-xs sm:text-[13px]">
              {surgicalAnalysis.howToApproach}
            </p>
          </div>
        ),
      }
    );
  } else if (activeNode === 'clues') {
    surgicalAnalysis.clinicalClues.forEach((clue: ClinicalClue, idx: number) => {
      const meta =
        CLUE_CATEGORY_META[clue.category] ||
        CLUE_CATEGORY_META.pivote_diagnostico;
      const isSelected = activeClueQuote === clue.quote;

      slides.push({
        id: `clue-${idx}`,
        shortLabel: `Pista ${idx + 1}`,
        onActivate: () => {
          if (!highlightCluesInVignette) onToggleHighlightClues();
          onSelectClueQuote(clue.quote);
        },
        content: (
          <div
            onClick={() => {
              if (!highlightCluesInVignette) onToggleHighlightClues();
              onSelectClueQuote(isSelected ? null : clue.quote);
            }}
            className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
              meta.borderClass
            } ${isSelected ? 'ring-2 ring-pink-400' : ''}`}
          >
            <div className="flex items-center justify-between gap-2 font-ui">
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleHighlightClues();
                }}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                  highlightCluesInVignette
                    ? 'bg-emerald-200/80 text-emerald-950 border-emerald-300'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {highlightCluesInVignette ? 'Subrayado ON' : 'Subrayado OFF'}
              </button>
            </div>
            <div className="text-xs font-semibold text-slate-900 italic bg-white/70 px-2.5 py-1 rounded-lg border border-white">
              “{clue.quote}”
            </div>
            <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed pt-0.5">
              <strong className="text-slate-900">Orienta: </strong>
              {clue.significance}
            </p>
          </div>
        ),
      });
    });
  } else if (activeNode === 'distractors') {
    data.options.forEach((opt) => {
      const breakdown = surgicalAnalysis.optionBreakdowns.find(
        (b) => b.key === opt.key
      );
      const isCorrect = opt.key === data.correctAnswerKey;
      const isUserChoice = selectedOption === opt.key;

      slides.push({
        id: `dist-${opt.key}`,
        shortLabel: `Clave ${opt.key}`,
        content: (
          <div
            className={`p-3 rounded-xl border space-y-1.5 ${
              isCorrect
                ? 'border-emerald-200 bg-emerald-50/85'
                : isUserChoice
                ? 'border-rose-200 bg-rose-50/85'
                : 'border-slate-200 bg-slate-50/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-ui">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-5 h-5 rounded-md font-mono font-bold text-[11px] flex items-center justify-center shrink-0 ${
                    isCorrect
                      ? 'bg-emerald-200 text-emerald-950'
                      : isUserChoice
                      ? 'bg-rose-200 text-rose-950'
                      : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {opt.key}
                </span>
                <span className="text-[11px] font-bold text-slate-900 truncate">
                  {breakdown?.distractorRole ||
                    (isCorrect ? 'Respuesta Correcta' : 'Distractor')}
                </span>
              </div>
              {isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
            </div>

            <p className="text-[11px] text-slate-700 italic bg-white/75 px-2 py-1 rounded-lg border border-slate-200/60">
              {opt.text}
            </p>

            {breakdown && (
              <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed pt-0.5">
                {breakdown.tacticalAnalysis}
              </p>
            )}

            {!isCorrect && onOpenDiscardModal && (
              <div className="pt-1.5 flex items-center justify-end font-ui">
                <button
                  type="button"
                  onClick={() => onOpenDiscardModal(opt.key, opt.text)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-100 hover:bg-rose-200 border border-rose-300 text-[11px] font-bold text-rose-950 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-rose-700" />
                  <span>¿Por qué es falsa? (IA)</span>
                </button>
              </div>
            )}
          </div>
        ),
      });
    });
  } else if (activeNode === 'algorithm') {
    slides.push(
      {
        id: 'algo-pearl',
        shortLabel: '1. Perla MIR',
        content: (
          <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 text-[10px] font-bold text-amber-900 uppercase font-ui tracking-wide">
                <Lightbulb className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Perla MIR de Alto Rendimiento</span>
              </div>
              {onOpenMnemonicModal && (
                <button
                  type="button"
                  onClick={onOpenMnemonicModal}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-200/90 hover:bg-amber-300 text-[10px] font-bold text-amber-950 font-ui transition-colors cursor-pointer"
                >
                  <Brain className="w-3 h-3 text-amber-800" />
                  <span>Mnemotecnia IA</span>
                </button>
              )}
            </div>
            <p className="text-xs sm:text-[13px] font-medium text-amber-950 leading-relaxed">
              {surgicalAnalysis.mirPearl}
            </p>
          </div>
        ),
      },
      {
        id: 'algo-steps',
        shortLabel: '2. Algoritmo',
        content: (
          <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200/80 space-y-1.5">
            <div className="text-[10px] font-bold text-indigo-900 uppercase font-ui tracking-wide">
              Algoritmo de Decisión Clínica
            </div>
            <ol className="space-y-1.5">
              {surgicalAnalysis.decisionAlgorithm.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-1.5 text-xs text-slate-800 leading-snug"
                >
                  <span className="w-4 h-4 rounded-full bg-indigo-200/90 text-indigo-950 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step.replace(/^\d+\.\s*/, '')}</span>
                </li>
              ))}
            </ol>
          </div>
        ),
      },
      {
        id: 'algo-synthesis',
        shortLabel: '3. Síntesis',
        content: (
          <div className="p-3 rounded-xl bg-pink-50/60 border border-pink-200/80 space-y-1.5">
            <div className="flex items-center gap-1 text-[10px] font-bold text-pink-900 uppercase font-ui tracking-wide">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Síntesis Clínica</span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">
              {data.explanation}
            </p>
          </div>
        ),
      }
    );
  }

  const totalSlides = slides.length;
  const safeIndex = Math.min(Math.max(0, slideIndex), Math.max(0, totalSlides - 1));
  const currentSlide = slides[safeIndex];

  const goToSlide = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= totalSlides) return;
    setSlideDirection(nextIdx > safeIndex ? 1 : -1);
    setSlideIndex(nextIdx);
    slides[nextIdx]?.onActivate?.();
  };

  const handlePrevSlide = () => {
    if (safeIndex > 0) {
      goToSlide(safeIndex - 1);
    } else if (totalSlides > 1) {
      goToSlide(totalSlides - 1);
    }
  };

  const handleNextSlide = () => {
    if (safeIndex < totalSlides - 1) {
      goToSlide(safeIndex + 1);
    } else if (totalSlides > 1) {
      goToSlide(0);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const deltaX = t.clientX - touchStartRef.current.x;
    const deltaY = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Detectar deslizamiento horizontal dentro de la tarjeta de disección
    if (Math.abs(deltaX) > 34 && Math.abs(deltaX) >= Math.abs(deltaY)) {
      if (deltaX < 0) handleNextSlide();
      else handlePrevSlide();
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-label="Desplegable interactivo de disección quirúrgica"
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      className="w-full origin-bottom bg-white/98 backdrop-blur-xl border border-pink-200/80 rounded-2xl shadow-lg overflow-hidden select-none"
    >
      {/* Cabecera pastel con título e indicador de progreso táctil */}
      <div
        className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 font-ui ${headerMeta.bg}`}
      >
        <span className="text-xs font-bold tracking-tight truncate">
          {headerMeta.title}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {totalSlides > 1 && (
            <button
              type="button"
              onClick={handleNextSlide}
              title="Toca para avanzar o desliza lateralmente"
              className="flex items-center gap-1 bg-white/85 hover:bg-white px-2 py-0.5 rounded-lg border border-white/90 font-mono text-[10px] font-bold text-slate-700 cursor-pointer"
            >
              <span>
                {safeIndex + 1}/{totalSlides}
              </span>
              <span className="text-[9px] font-sans font-semibold text-pink-700">
                ↔
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Selector rápido interactivo de sub-tarjetas (tap) + gesto swipe sin barra de scroll */}
      <div className="p-2.5 sm:p-3 space-y-2 font-elegant overflow-hidden">
        {totalSlides > 1 && (
          <div className="flex items-center justify-between gap-1.5 font-ui">
            <div className="flex items-center gap-1 flex-wrap">
              {slides.map((s, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                      isActive
                        ? headerMeta.pillActive
                        : 'bg-slate-50 text-slate-500 border-slate-200/80 hover:bg-slate-100'
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Contenedor deslizable de la tarjeta activa (sin scrollbar) */}
        <div className="relative overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide?.id || safeIndex}
              initial={{ opacity: 0, x: slideDirection > 0 ? 32 : -32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: slideDirection > 0 ? -32 : 32 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              drag={totalSlides > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -35) {
                  handleNextSlide();
                } else if (info.offset.x > 35) {
                  handlePrevSlide();
                }
              }}
              className="cursor-grab active:cursor-grabbing"
            >
              {currentSlide?.content}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Indicador de progreso táctil (tap) inferior sin botones de flecha */}
        {totalSlides > 1 && (
          <div className="flex items-center justify-between pt-0.5 font-ui">
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={s.shortLabel}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeIndex
                      ? 'w-6 bg-pink-400'
                      : 'w-2 bg-pink-200/70 hover:bg-pink-300'
                  }`}
                />
              ))}
            </div>

            <span className="text-[10px] font-semibold text-pink-800/75">
              Desliza ↔ o toca los puntos
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default SurgicalAnalysisPanel;
