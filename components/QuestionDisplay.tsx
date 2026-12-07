import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  Scissors,
  Eye,
  MinusCircle,
  X,
  ArrowLeftRight,
  Heart,
  Maximize2,
  Minimize2,
  StickyNote,
  Trash2,
  Layers,
  List,
  Sparkles,
  Brain,
  Scale,
  GraduationCap,
} from 'lucide-react';
import {
  QuestionData,
  UserQuestionState,
  ClinicalClue,
  ClueCategory,
} from '../types';
import SurgicalAnalysisPanel, {
  FloatingNodeType,
} from './SurgicalAnalysisPanel';
import { OptionDiscardModal } from './OptionDiscardModal';
import {
  ClinicalTutorDrawer,
  loadSavedTutorConsultations,
} from './ClinicalTutorDrawer';
import { MnemonicModal } from './MnemonicModal';
import { DifferentialDiagModal } from './DifferentialDiagModal';
import {
  IconSurgicalFocus,
  IconXRayScanner,
  IconDistractorAutopsy,
  IconDecisionAlgorithm,
} from './DissectionIcons';

export type QuestionProgressStatus =
  | 'unanswered'
  | 'skipped'
  | 'correct'
  | 'incorrect';

interface QuestionDisplayProps {
  data: QuestionData;
  questionNumber: number;
  totalQuestions: number;
  userState: UserQuestionState;
  autoDissect: boolean;
  isMobileCompact: boolean;
  onSelectOption: (key: string) => void;
  onLeaveBlank: () => void;
  onToggleStrikeOption: (key: string) => void;
  onToggleReveal: () => void;
  onUpdateQuickNote?: (note: string) => void;
  onSwipeNext?: () => void;
  onSwipePrev?: () => void;
  onJumpToQuestion?: (index: number) => void;
  questionStatuses?: QuestionProgressStatus[];
  hasNext?: boolean;
  hasPrev?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
}

const CLUE_HIGHLIGHT_STYLES: Record<ClueCategory, string> = {
  pivote_diagnostico:
    'bg-emerald-200/80 text-emerald-950 border-b-2 border-emerald-500 px-1 rounded-xs font-medium',
  dato_excluyente:
    'bg-sky-200/80 text-sky-950 border-b-2 border-sky-500 px-1 rounded-xs font-medium',
  demografia_contexto:
    'bg-amber-200/80 text-amber-950 border-b-2 border-amber-500 px-1 rounded-xs font-medium',
  ruido_distractor:
    'bg-rose-200/70 text-rose-950 line-through decoration-rose-500 px-1 rounded-xs',
};

const QuestionDisplay: React.FC<QuestionDisplayProps> = ({
  data,
  questionNumber,
  totalQuestions,
  userState,
  autoDissect,
  onSelectOption,
  onLeaveBlank,
  onToggleStrikeOption,
  onToggleReveal,
  onUpdateQuickNote,
  onSwipeNext,
  onSwipePrev,
  onJumpToQuestion,
  questionStatuses = [],
  hasNext = false,
  hasPrev = false,
  isFavorite = false,
  onToggleFavorite,
  isFocusMode = false,
  onToggleFocusMode,
}) => {
  const [highlightCluesInVignette, setHighlightCluesInVignette] =
    useState<boolean>(false);
  const [activeClueQuote, setActiveClueQuote] = useState<string | null>(null);
  const [floatingNode, setFloatingNode] = useState<FloatingNodeType | null>(
    null
  );
  const [lastDissectionNode, setLastDissectionNode] =
    useState<FloatingNodeType>('recognition');
  const [horizontalDir, setHorizontalDir] = useState<number>(1);
  const [isPostItOpen, setIsPostItOpen] = useState<boolean>(false);
  const postItInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Estado para deslizar las Claves (A–D) horizontalmente (1x1) para que toda la pregunta quepa en la pantalla del celular
  const [clavesViewMode, setClavesViewMode] = useState<'slide' | 'list'>(
    'slide'
  );
  const [activeClaveIndex, setActiveClaveIndex] = useState<number>(0);
  const [claveSlideDir, setClaveSlideDir] = useState<number>(1);
  const claveTouchStartXRef = useRef<number | null>(null);
  const claveTouchStartYRef = useRef<number | null>(null);

  // Referencias para navegación gestual pura (swipe lateral izquierda/derecha entre preguntas)
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const pointerStartXRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);

  // Estados para herramientas de IA a demanda (Ahorro de tokens: consultas puntuales)
  const [discardModalOpt, setDiscardModalOpt] = useState<{
    key: string;
    text: string;
  } | null>(null);
  const [isTutorOpen, setIsTutorOpen] = useState<boolean>(false);
  const [isMnemonicOpen, setIsMnemonicOpen] = useState<boolean>(false);
  const [isDiffDiagOpen, setIsDiffDiagOpen] = useState<boolean>(false);

  // Número de consultas guardadas en el historial local para esta pregunta específica
  const [tutorCaseCount, setTutorCaseCount] = useState<number>(0);

  useEffect(() => {
    const updateTutorCount = () => {
      const allSaved = loadSavedTutorConsultations();
      const count = allSaved.filter(
        (c) =>
          c.questionNumber === questionNumber ||
          (data.question && c.questionLeadIn === data.question)
      ).length;
      setTutorCaseCount(count);
    };

    updateTutorCount();

    window.addEventListener('simula_mir_tutor_updated', updateTutorCount);
    window.addEventListener('storage', updateTutorCount);
    return () => {
      window.removeEventListener('simula_mir_tutor_updated', updateTutorCount);
      window.removeEventListener('storage', updateTutorCount);
    };
  }, [questionNumber, data.question]);

  const {
    selectedOption,
    isSkipped,
    isRevealed,
    struckOptions,
    quickNote = '',
  } = userState;
  const hasQuickNote = quickNote.trim().length > 0;
  const isDissecting = floatingNode !== null;

  useEffect(() => {
    setActiveClueQuote(null);
    setIsPostItOpen(false);
    // Sincronizar la clave activa con la opción seleccionada (o con la primera clave 'A') al cambiar de pregunta
    if (selectedOption) {
      const idx = data.options.findIndex((o) => o.key === selectedOption);
      setActiveClaveIndex(idx >= 0 ? idx : 0);
    } else {
      setActiveClaveIndex(0);
    }
    if (isRevealed && autoDissect) {
      setHighlightCluesInVignette(true);
      setFloatingNode('recognition');
      setLastDissectionNode('recognition');
    } else if (!isRevealed) {
      setHighlightCluesInVignette(false);
      setFloatingNode(null);
    }
  }, [questionNumber, isRevealed, autoDissect]);

  const handleOptionClick = (key: string) => {
    const clickedIdx = data.options.findIndex((o) => o.key === key);
    if (clickedIdx >= 0) {
      setActiveClaveIndex(clickedIdx);
    }
    if (isRevealed) {
      setLastDissectionNode('distractors');
      setFloatingNode('distractors');
      return;
    }
    onSelectOption(key);
    if (autoDissect) {
      setHighlightCluesInVignette(true);
      setLastDissectionNode('recognition');
      setFloatingNode('recognition');
    }
  };

  const handleSkipAndAnalyze = () => {
    if (isRevealed) return;
    onLeaveBlank();
    if (autoDissect) {
      setHighlightCluesInVignette(true);
      setLastDissectionNode('recognition');
      setFloatingNode('recognition');
    }
  };

  const toggleFloatingNode = (node: FloatingNodeType) => {
    if (floatingNode === node) {
      setFloatingNode(null);
    } else {
      setLastDissectionNode(node);
      setFloatingNode(node);
      if (node === 'clues') {
        setHighlightCluesInVignette(true);
      }
    }
  };

  // Alternar entre Claves (A–D) y Disección
  const handleHorizontalSwipeToggle = (dir: number = 1) => {
    setHorizontalDir(dir);
    if (floatingNode !== null) {
      setLastDissectionNode(floatingNode);
      setFloatingNode(null);
    } else {
      setFloatingNode(lastDissectionNode || 'recognition');
    }
  };

  // Deslizar entre Claves A <-> B <-> C <-> D dentro del carrusel de claves
  const goToClaveIndex = (nextIdx: number, dir?: number) => {
    const count = data.options.length || 4;
    const wrapped = ((nextIdx % count) + count) % count;
    setClaveSlideDir(
      dir !== undefined ? dir : wrapped >= activeClaveIndex ? 1 : -1
    );
    setActiveClaveIndex(wrapped);
  };

  const handleClaveTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (e.touches.length === 1) {
      claveTouchStartXRef.current = e.touches[0].clientX;
      claveTouchStartYRef.current = e.touches[0].clientY;
    }
  };

  const handleClaveTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (
      claveTouchStartXRef.current === null ||
      claveTouchStartYRef.current === null ||
      e.changedTouches.length === 0
    ) {
      return;
    }
    const dx = e.changedTouches[0].clientX - claveTouchStartXRef.current;
    const dy = e.changedTouches[0].clientY - claveTouchStartYRef.current;
    claveTouchStartXRef.current = null;
    claveTouchStartYRef.current = null;

    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      if (dx < 0) {
        goToClaveIndex(activeClaveIndex + 1, 1);
      } else {
        goToClaveIndex(activeClaveIndex - 1, -1);
      }
    }
  };

  // Navegación gestual pura: deslizamiento lateral (swipe izquierda/derecha) como acción principal para cambiar de pregunta
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartYRef.current = e.touches[0].clientY;
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (
      touchStartYRef.current === null ||
      touchStartXRef.current === null ||
      e.changedTouches.length === 0
    ) {
      return;
    }
    const deltaY = touchStartYRef.current - e.changedTouches[0].clientY;
    const signedDeltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const absDeltaX = Math.abs(signedDeltaX);

    touchStartYRef.current = null;
    touchStartXRef.current = null;

    // Swipe lateral (izquierda -> siguiente pregunta, derecha -> pregunta anterior)
    if (absDeltaX > 44 && absDeltaX > Math.abs(deltaY) * 1.2) {
      if (signedDeltaX < 0 && hasNext && onSwipeNext) {
        onSwipeNext();
      } else if (signedDeltaX > 0 && hasPrev && onSwipePrev) {
        onSwipePrev();
      }
      return;
    }
  };

  const handleCardPointerDown = (e: React.PointerEvent) => {
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
  };

  const handleCardPointerUp = (e: React.PointerEvent) => {
    if (pointerStartXRef.current === null || pointerStartYRef.current === null)
      return;
    const dx = e.clientX - pointerStartXRef.current;
    const dy = e.clientY - pointerStartYRef.current;
    pointerStartXRef.current = null;
    pointerStartYRef.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0 && hasNext && onSwipeNext) {
        onSwipeNext();
      } else if (dx > 0 && hasPrev && onSwipePrev) {
        onSwipePrev();
      }
    }
  };

  const renderedVignette = useMemo(() => {
    const text = data.vignette;
    const clues = data.surgicalAnalysis?.clinicalClues || [];
    if (!highlightCluesInVignette || clues.length === 0) {
      return <span>{text}</span>;
    }

    interface MatchSpan {
      start: number;
      end: number;
      clue: ClinicalClue;
    }

    const spans: MatchSpan[] = [];
    const lowerText = text.toLowerCase();

    clues.forEach((clue) => {
      const cleanQuote = clue.quote.trim();
      if (!cleanQuote) return;
      const idx = lowerText.indexOf(cleanQuote.toLowerCase());
      if (idx !== -1) {
        spans.push({
          start: idx,
          end: idx + cleanQuote.length,
          clue,
        });
      }
    });

    if (spans.length === 0) {
      return <span>{text}</span>;
    }

    spans.sort((a, b) => a.start - b.start);
    const nonOverlapping: MatchSpan[] = [];
    let lastEnd = 0;
    for (const sp of spans) {
      if (sp.start >= lastEnd) {
        nonOverlapping.push(sp);
        lastEnd = sp.end;
      }
    }

    const elements: React.ReactNode[] = [];
    let cursor = 0;

    nonOverlapping.forEach((sp, i) => {
      if (sp.start > cursor) {
        elements.push(
          <span key={`txt-${i}`}>{text.slice(cursor, sp.start)}</span>
        );
      }
      const highlightStyle =
        CLUE_HIGHLIGHT_STYLES[sp.clue.category] ||
        'bg-sky-200/80 text-sky-950 border-b-2 border-sky-500 px-1';
      const isFocused = activeClueQuote === sp.clue.quote;

      elements.push(
        <mark
          key={`mark-${i}`}
          onClick={() =>
            setActiveClueQuote(isFocused ? null : sp.clue.quote)
          }
          className={`cursor-pointer transition-all ${highlightStyle} ${
            isFocused ? 'ring-2 ring-pink-500' : ''
          }`}
        >
          {text.slice(sp.start, sp.end)}
        </mark>
      );
      cursor = sp.end;
    });

    if (cursor < text.length) {
      elements.push(<span key="txt-end">{text.slice(cursor)}</span>);
    }

    return elements;
  }, [
    data.vignette,
    data.surgicalAnalysis,
    highlightCluesInVignette,
    activeClueQuote,
  ]);

  const activeClueObj = useMemo(() => {
    if (!activeClueQuote || !data.surgicalAnalysis?.clinicalClues) return null;
    return (
      data.surgicalAnalysis.clinicalClues.find(
        (c) => c.quote === activeClueQuote
      ) || null
    );
  }, [activeClueQuote, data.surgicalAnalysis]);

  const correctOptionObj = data.options.find(
    (o) => o.key === data.correctAnswerKey
  );
  const selectedOptionObj = data.options.find((o) => o.key === selectedOption);

  const dissectionNodes: {
    id: FloatingNodeType;
    title: string;
    pastelBg: string;
    pastelActive: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'recognition',
      title: 'Enfoque',
      pastelBg: 'bg-sky-100/95 text-sky-900 border-sky-200 hover:bg-sky-200/80',
      pastelActive:
        'bg-sky-200 text-sky-950 border-sky-400 ring-2 ring-sky-300 -translate-y-1 shadow-md',
      Icon: IconSurgicalFocus,
    },
    {
      id: 'clues',
      title: 'Orienta',
      pastelBg:
        'bg-emerald-100/95 text-emerald-900 border-emerald-200 hover:bg-emerald-200/80',
      pastelActive:
        'bg-emerald-200 text-emerald-950 border-emerald-400 ring-2 ring-emerald-300 -translate-y-1 shadow-md',
      Icon: IconXRayScanner,
    },
    {
      id: 'distractors',
      title: 'Distractores',
      pastelBg:
        'bg-rose-100/95 text-rose-900 border-rose-200 hover:bg-rose-200/80',
      pastelActive:
        'bg-rose-200 text-rose-950 border-rose-400 ring-2 ring-rose-300 -translate-y-1 shadow-md',
      Icon: IconDistractorAutopsy,
    },
    {
      id: 'algorithm',
      title: 'Algoritmo',
      pastelBg:
        'bg-amber-100/95 text-amber-900 border-amber-200 hover:bg-amber-200/80',
      pastelActive:
        'bg-amber-200 text-amber-950 border-amber-400 ring-2 ring-amber-300 -translate-y-1 shadow-md',
      Icon: IconDecisionAlgorithm,
    },
  ];

  const safeClaveIndex = Math.min(
    Math.max(0, activeClaveIndex),
    Math.max(0, data.options.length - 1)
  );
  const activeClaveOption = data.options[safeClaveIndex] || data.options[0];

  return (
    <div className="pb-24 space-y-2">
      <article
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handleCardPointerDown}
        onPointerUp={handleCardPointerUp}
        className="relative bg-white rounded-2xl border border-pink-100 shadow-xs p-2.5 sm:p-3.5 space-y-2 select-none sm:select-text font-elegant"
      >
        {/* En Modo Focus, barra compacta superior de navegación táctil por pregunta */}
        {isFocusMode && totalQuestions > 1 && (
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-pink-100/80 font-ui">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
              {Array.from({ length: totalQuestions }).map((_, idx) => {
                const isCurrent = idx + 1 === questionNumber;
                const status = questionStatuses[idx] || 'unanswered';
                let pillClass = 'bg-slate-100 text-slate-700';
                if (status === 'correct') {
                  pillClass = 'bg-emerald-200 text-emerald-950';
                } else if (status === 'incorrect') {
                  pillClass = 'bg-rose-200 text-rose-950';
                } else if (status === 'skipped') {
                  pillClass = 'bg-amber-200 text-amber-950';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onJumpToQuestion?.(idx)}
                    title={`Ir al Caso ${idx + 1}`}
                    className={`w-5 h-5 rounded-md font-mono text-[10px] font-bold transition-all cursor-pointer shrink-0 ${pillClass} ${
                      isCurrent ? 'ring-2 ring-pink-400 scale-105' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            {onToggleFocusMode && (
              <button
                type="button"
                onClick={onToggleFocusMode}
                className="px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-sky-200/90 border-sky-400 text-sky-950 flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Minimize2 className="w-3 h-3" />
                <span>Salir Focus</span>
              </button>
            )}
          </div>
        )}

        {/* POST-IT VIRTUAL ('NOTAS RÁPIDAS') SOBRE LA PREGUNTA ACTIVA */}
        <AnimatePresence>
          {isPostItOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="relative rounded-2xl bg-amber-100/95 border-2 border-amber-300 shadow-md overflow-hidden font-ui"
            >
              {/* Cinta adhesiva superior estilo Post-it */}
              <div className="bg-amber-200/85 px-3 py-1.5 border-b border-amber-300/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-amber-950">
                  <StickyNote className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                  <span className="text-[11px] font-bold tracking-tight">
                    Notas Rápidas · Post-it Caso #{questionNumber}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {hasQuickNote && onUpdateQuickNote && (
                    <button
                      type="button"
                      onClick={() => onUpdateQuickNote('')}
                      title="Borrar nota del Post-it"
                      className="p-1 rounded-lg hover:bg-amber-300/60 text-amber-900 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsPostItOpen(false)}
                    title="Minimizar Post-it"
                    className="p-1 rounded-lg hover:bg-amber-300/60 text-amber-950 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-2.5 space-y-2">
                {/* Etiquetas rápidas de razonamiento clínico con 1 toque */}
                <div className="flex flex-wrap items-center gap-1">
                  {[
                    '🎯 Mi sospecha: ',
                    '❌ Descarto: ',
                    '⚠️ Dato clave: ',
                  ].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        if (!onUpdateQuickNote) return;
                        const prefix =
                          quickNote && !quickNote.endsWith('\n')
                            ? `${quickNote}\n${tag}`
                            : `${quickNote}${tag}`;
                        onUpdateQuickNote(prefix);
                        postItInputRef.current?.focus();
                      }}
                      className="px-2 py-0.5 rounded-lg bg-white/85 hover:bg-white border border-amber-300 text-[10px] font-bold text-amber-950 transition-colors cursor-pointer"
                    >
                      + {tag.trim()}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={postItInputRef}
                  value={quickNote}
                  onChange={(e) => onUpdateQuickNote?.(e.target.value)}
                  rows={2}
                  placeholder="Escribe aquí tu hipótesis diagnóstica, por qué descartas opciones o tus dudas antes de ver la respuesta..."
                  className="w-full rounded-xl bg-amber-50/90 border border-amber-300/90 px-2.5 py-1.5 text-xs text-amber-950 placeholder:text-amber-800/60 focus:outline-none focus:ring-2 focus:ring-amber-400 font-elegant leading-relaxed resize-none"
                />

                <div className="flex items-center justify-between text-[10px] text-amber-900/80">
                  <span>Se guarda automáticamente en esta pregunta</span>
                  <button
                    type="button"
                    onClick={() => setIsPostItOpen(false)}
                    className="px-2 py-0.5 rounded-lg bg-amber-200/90 hover:bg-amber-300 text-amber-950 font-bold cursor-pointer"
                  >
                    Listo
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tira compacta del Post-it cuando está minimizado pero tiene notas escritas */}
        {!isPostItOpen && hasQuickNote && (
          <button
            type="button"
            onClick={() => setIsPostItOpen(true)}
            className="w-full text-left px-2.5 py-1.5 rounded-xl bg-amber-100/90 hover:bg-amber-200/80 border border-amber-300 shadow-2xs flex items-start justify-between gap-2 transition-colors cursor-pointer"
          >
            <div className="flex items-start gap-2 min-w-0">
              <StickyNote className="w-3.5 h-3.5 text-amber-800 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 truncate font-elegant">
                <strong className="font-ui font-bold">Tu Post-it: </strong>
                <span>{quickNote}</span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-amber-900 font-ui shrink-0">
              Editar
            </span>
          </button>
        )}

        {/* CUERPO DEL CASO CLÍNICO + ICONOS VERTICALES AL LADO PARA DAR MÁXIMO ESPACIO A LA PREGUNTA */}
        <div className="overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isDissecting ? 'dissection-summary' : 'claves-view'}
              initial={{ opacity: 0, x: horizontalDir > 0 ? 32 : -32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: horizontalDir > 0 ? -32 : 32 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2"
            >
              {!isDissecting ? (
                <>
                  {/* Enunciado clínico a la izquierda + Columna vertical de iconos de herramientas a la derecha */}
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-ui">
                        <button
                          type="button"
                          onClick={() => {
                            if (onJumpToQuestion && totalQuestions > 1) {
                              onJumpToQuestion(questionNumber % totalQuestions);
                            }
                          }}
                          title="Toca para avanzar al siguiente caso o desliza lateralmente"
                          className="px-1.5 py-0.5 rounded-md bg-pink-100/90 hover:bg-pink-200/80 border border-pink-200 font-bold text-pink-950 font-mono text-[10px] whitespace-nowrap transition-colors cursor-pointer shrink-0"
                        >
                          #{questionNumber}/{totalQuestions}
                        </button>
                        <span className="truncate font-semibold text-pink-700">
                          {data.surgicalAnalysis?.questionType || 'Caso MIR'}
                        </span>
                      </div>

                      <div className="max-h-[28vh] sm:max-h-[34vh] overflow-y-auto pr-1">
                        <p className="text-slate-800 text-xs sm:text-[13.5px] leading-[1.58]">
                          {renderedVignette}
                        </p>
                      </div>

                      {highlightCluesInVignette && activeClueObj && (
                        <div className="p-2 rounded-xl bg-emerald-100/90 text-emerald-950 text-xs border border-emerald-300 flex items-start justify-between gap-2">
                          <p className="leading-snug">
                            <strong>Orienta:</strong> {activeClueObj.significance}
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveClueQuote(null)}
                            className="p-0.5 text-emerald-800 hover:text-emerald-950 shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Barra lateral vertical de iconos compactos al lado del enunciado */}
                    <div
                      onTouchStart={(e) => e.stopPropagation()}
                      onTouchEnd={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="flex flex-col items-center gap-1.5 pl-1.5 border-l border-pink-100/80 shrink-0 font-ui"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsPostItOpen((prev) => {
                            const next = !prev;
                            if (next) {
                              window.setTimeout(
                                () => postItInputRef.current?.focus(),
                                60
                              );
                            }
                            return next;
                          });
                        }}
                        aria-label="Notas Rápidas (Post-it virtual)"
                        title="Notas Rápidas (Post-it)"
                        className={`relative w-7 h-7 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                          isPostItOpen || hasQuickNote
                            ? 'bg-amber-200/95 border-amber-400 text-amber-950 shadow-2xs'
                            : 'bg-amber-50/90 border-amber-200 text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        <StickyNote className="w-3.5 h-3.5 text-amber-800" />
                        {hasQuickNote && (
                          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-600 border border-white" />
                        )}
                      </button>

                      {/* Botón Tutor IA rápido en la columna lateral */}
                      <button
                        type="button"
                        onClick={() => setIsTutorOpen(true)}
                        aria-label="Tutor IA: dudas del caso"
                        title={
                          tutorCaseCount > 0
                            ? `Tutor IA: ${tutorCaseCount} consulta(s) guardada(s) en este caso`
                            : 'Tutor IA: dudas específicas del caso clínico'
                        }
                        className={`relative w-7 h-7 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                          isTutorOpen
                            ? 'bg-sky-200/95 border-sky-400 text-sky-950 shadow-2xs'
                            : 'bg-sky-50/90 border-sky-200 text-sky-800 hover:bg-sky-100'
                        }`}
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        {tutorCaseCount > 0 && (
                          <span
                            title={`${tutorCaseCount} duda(s) guardada(s)`}
                            className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-sky-600 text-white text-[9px] font-bold flex items-center justify-center shadow-xs"
                          >
                            {tutorCaseCount}
                          </span>
                        )}
                      </button>

                      {onToggleFavorite && (
                        <button
                          type="button"
                          onClick={onToggleFavorite}
                          aria-label={
                            isFavorite
                              ? 'Quitar de favoritos'
                              : 'Guardar en favoritos'
                          }
                          title={
                            isFavorite
                              ? 'Guardada en Favoritos (toca para quitar)'
                              : 'Marcar pregunta como Favorita'
                          }
                          className={`w-7 h-7 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                            isFavorite
                              ? 'bg-pink-200/90 border-pink-400 text-pink-950 shadow-2xs'
                              : 'bg-pink-50/70 border-pink-200 text-pink-700 hover:bg-pink-100'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              isFavorite
                                ? 'fill-pink-600 text-pink-600'
                                : 'text-pink-500'
                            }`}
                          />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setHighlightCluesInVignette((prev) => !prev)
                        }
                        title="Resaltar pistas clínicas en el enunciado"
                        className={`w-7 h-7 rounded-lg border transition-colors flex items-center justify-center cursor-pointer ${
                          highlightCluesInVignette
                            ? 'bg-emerald-200/80 border-emerald-300 text-emerald-950'
                            : 'bg-pink-50 border-pink-200 text-pink-900 hover:bg-pink-100/70'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {onToggleFocusMode && (
                        <button
                          type="button"
                          onClick={onToggleFocusMode}
                          title={
                            isFocusMode
                              ? 'Salir de Modo Focus'
                              : 'Modo Focus: pantalla completa sin distracciones'
                          }
                          className={`w-7 h-7 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
                            isFocusMode
                              ? 'bg-sky-200/90 border-sky-400 text-sky-950 shadow-2xs'
                              : 'bg-sky-50/90 border-sky-200 text-sky-900 hover:bg-sky-100'
                          }`}
                        >
                          {isFocusMode ? (
                            <Minimize2 className="w-3.5 h-3.5" />
                          ) : (
                            <Maximize2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pregunta y Claves (Opciones A–D) Deslizables */}
                  <div className="bg-pink-50/45 p-2.5 sm:p-3 rounded-xl border border-pink-100/90 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <HelpCircle className="w-4 h-4 text-pink-600 mt-0.5 shrink-0" />
                        <h3 className="font-bold text-slate-900 text-xs sm:text-[13.5px] leading-snug">
                          {data.question}
                        </h3>
                      </div>
                    </div>

                    {/* Barra táctil de Claves A–D + Conmutador Deslizar (1x1) / Lista (4) */}
                    <div
                      onTouchStart={(e) => e.stopPropagation()}
                      onTouchEnd={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="flex items-center justify-between gap-1.5 pt-0.5 font-ui"
                    >
                      <div className="flex items-center gap-1">
                        {data.options.map((opt, idx) => {
                          const isCurrentSlide =
                            clavesViewMode === 'slide' &&
                            idx === safeClaveIndex;
                          const isOptSelected = selectedOption === opt.key;
                          const isOptStruck = struckOptions.includes(opt.key);
                          const isOptCorrect =
                            opt.key === data.correctAnswerKey;

                          let tabClasses =
                            'bg-white text-slate-700 border-pink-200/90 hover:bg-pink-100/60';
                          if (!isRevealed) {
                            if (isOptSelected) {
                              tabClasses =
                                'bg-sky-200 text-sky-950 border-sky-400';
                            } else if (isOptStruck) {
                              tabClasses =
                                'bg-slate-100 text-slate-400 border-slate-200 line-through';
                            }
                          } else {
                            if (isOptCorrect) {
                              tabClasses =
                                'bg-emerald-200 text-emerald-950 border-emerald-400';
                            } else if (isOptSelected && !isOptCorrect) {
                              tabClasses =
                                'bg-rose-200 text-rose-950 border-rose-400';
                            }
                          }

                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                if (clavesViewMode === 'slide') {
                                  if (idx === safeClaveIndex) {
                                    handleOptionClick(opt.key);
                                  } else {
                                    goToClaveIndex(
                                      idx,
                                      idx >= safeClaveIndex ? 1 : -1
                                    );
                                  }
                                } else {
                                  handleOptionClick(opt.key);
                                }
                              }}
                              title={`Clave ${opt.key}`}
                              className={`h-6 px-2.5 rounded-lg border font-mono text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${tabClasses} ${
                                isCurrentSlide
                                  ? 'ring-2 ring-pink-400 scale-105 shadow-2xs'
                                  : ''
                              }`}
                            >
                              <span>{opt.key}</span>
                              {!isRevealed && isOptSelected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-700" />
                              )}
                              {isRevealed && isOptCorrect && (
                                <CheckCircle2 className="w-3 h-3 text-emerald-800" />
                              )}
                              {isRevealed && isOptSelected && !isOptCorrect && (
                                <XCircle className="w-3 h-3 text-rose-700" />
                              )}
                            </button>
                          );
                        })}

                        {clavesViewMode === 'slide' && (
                          <span className="text-[10px] text-pink-800/80 font-medium ml-1 hidden xs:inline">
                            Desliza claves ↔
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setClavesViewMode((prev) =>
                            prev === 'slide' ? 'list' : 'slide'
                          )
                        }
                        title={
                          clavesViewMode === 'slide'
                            ? 'Ver las 4 claves en lista'
                            : 'Modo deslizar claves 1 a 1 (compacto para celular)'
                        }
                        className="px-2 py-0.5 rounded-lg bg-white/90 hover:bg-pink-100/70 border border-pink-200 text-[10px] font-bold text-pink-950 flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {clavesViewMode === 'slide' ? (
                          <>
                            <List className="w-3 h-3 text-pink-700" />
                            <span>Ver 4</span>
                          </>
                        ) : (
                          <>
                            <Layers className="w-3 h-3 text-pink-700" />
                            <span>Deslizar 1x1</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* MODO 1: CARRUSEL HORIZONTAL DE CLAVES (Por defecto para que toda la pantalla quepa en el celular) */}
                    {clavesViewMode === 'slide' && activeClaveOption ? (
                      <div
                        onTouchStart={handleClaveTouchStart}
                        onTouchEnd={handleClaveTouchEnd}
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerUp={(e) => e.stopPropagation()}
                        className="relative overflow-hidden select-none"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={activeClaveOption.key}
                            initial={{
                              opacity: 0,
                              x: claveSlideDir > 0 ? 34 : -34,
                            }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{
                              opacity: 0,
                              x: claveSlideDir > 0 ? -34 : 34,
                            }}
                            transition={{
                              duration: 0.14,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            drag="x"
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={0.2}
                            onDragEnd={(_, info) => {
                              if (info.offset.x < -30) {
                                goToClaveIndex(safeClaveIndex + 1, 1);
                              } else if (info.offset.x > 30) {
                                goToClaveIndex(safeClaveIndex - 1, -1);
                              }
                            }}
                            className="cursor-grab active:cursor-grabbing"
                          >
                            {(() => {
                              const isStruck = struckOptions.includes(
                                activeClaveOption.key
                              );
                              const isSelected =
                                selectedOption === activeClaveOption.key;
                              const isCorrect =
                                activeClaveOption.key === data.correctAnswerKey;

                              let containerClasses =
                                'border-pink-200/90 bg-white hover:border-pink-300';
                              if (!isRevealed) {
                                if (isSelected) {
                                  containerClasses =
                                    'border-sky-300 bg-sky-100/75 shadow-2xs';
                                } else if (isStruck) {
                                  containerClasses =
                                    'border-slate-200 bg-slate-100/60 opacity-60';
                                }
                              } else {
                                if (isCorrect) {
                                  containerClasses =
                                    'border-emerald-300 bg-emerald-100/75';
                                } else if (isSelected && !isCorrect) {
                                  containerClasses =
                                    'border-rose-300 bg-rose-100/75';
                                } else {
                                  containerClasses =
                                    'border-slate-200/80 bg-white/85 opacity-80';
                                }
                              }

                              return (
                                <div
                                  className={`w-full rounded-xl border-2 transition-all duration-150 flex items-stretch justify-between overflow-hidden min-h-[62px] ${containerClasses}`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOptionClick(activeClaveOption.key)
                                    }
                                    className="flex-1 text-left p-2.5 flex items-start gap-2.5 cursor-pointer"
                                  >
                                    <span
                                      className={`w-6 h-6 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 ${
                                        isRevealed && isCorrect
                                          ? 'bg-emerald-300 text-emerald-950'
                                          : isRevealed &&
                                            isSelected &&
                                            !isCorrect
                                          ? 'bg-rose-300 text-rose-950'
                                          : isSelected
                                          ? 'bg-sky-300 text-sky-950'
                                          : 'bg-pink-100 text-pink-950'
                                      }`}
                                    >
                                      {activeClaveOption.key}
                                    </span>

                                    <div className="flex-1 min-w-0 space-y-1">
                                      <span
                                        className={`block font-medium text-slate-800 text-xs sm:text-[13px] leading-snug ${
                                          isStruck && !isRevealed
                                            ? 'line-through text-slate-400'
                                            : ''
                                        }`}
                                      >
                                        {activeClaveOption.text}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[10px] font-ui font-semibold text-pink-800/75">
                                        {!isRevealed
                                          ? isSelected
                                            ? '✓ Clave marcada · Desliza ↔ para revisar A–D'
                                            : 'Toca para marcar esta clave · Desliza ↔ para ver otra'
                                          : isCorrect
                                          ? '✓ Respuesta correcta MIR · Toca para ver autopsia'
                                          : 'Toca para ver por qué es distractor'}
                                      </span>

                                      {isRevealed && !isCorrect && (
                                        <div className="pt-0.5">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setDiscardModalOpt({
                                                key: activeClaveOption.key,
                                                text: activeClaveOption.text,
                                              });
                                            }}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 border border-rose-300 text-[10px] font-bold text-rose-950 cursor-pointer transition-colors"
                                          >
                                            <Sparkles className="w-3 h-3 text-rose-700" />
                                            <span>¿Por qué es falsa? (IA)</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </button>

                                  <div className="flex flex-col items-center justify-between py-2 pr-2.5 shrink-0 font-ui">
                                    <span className="font-mono text-[9px] font-bold text-slate-400">
                                      {safeClaveIndex + 1}/{data.options.length}
                                    </span>
                                    {!isRevealed ? (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onToggleStrikeOption(
                                            activeClaveOption.key
                                          );
                                        }}
                                        className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                                          isStruck
                                            ? 'bg-rose-100 text-rose-800'
                                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                        }`}
                                        title="Tachar distractor"
                                      >
                                        <Scissors className="w-3.5 h-3.5" />
                                      </button>
                                    ) : isCorrect ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                                    ) : isSelected ? (
                                      <XCircle className="w-4 h-4 text-rose-600" />
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })()}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    ) : (
                      /* MODO 2: LISTA COMPLETA DE LAS 4 CLAVES */
                      <div className="grid gap-1.5">
                        {data.options.map((option) => {
                          const isStruck = struckOptions.includes(option.key);
                          const isSelected = selectedOption === option.key;
                          const isCorrect =
                            option.key === data.correctAnswerKey;

                          let containerClasses =
                            'border-slate-200/90 bg-white hover:border-pink-300';
                          if (!isRevealed) {
                            if (isSelected) {
                              containerClasses = 'border-sky-300 bg-sky-100/70';
                            } else if (isStruck) {
                              containerClasses =
                                'border-slate-200 bg-slate-100/60 opacity-55';
                            }
                          } else {
                            if (isCorrect) {
                              containerClasses =
                                'border-emerald-300 bg-emerald-100/70';
                            } else if (isSelected && !isCorrect) {
                              containerClasses =
                                'border-rose-300 bg-rose-100/70';
                            } else {
                              containerClasses =
                                'border-slate-200/80 bg-white/80 opacity-75';
                            }
                          }

                          return (
                            <div
                              key={option.key}
                              className={`w-full rounded-xl border transition-all duration-150 flex items-stretch justify-between overflow-hidden ${containerClasses}`}
                            >
                              <button
                                type="button"
                                onClick={() => handleOptionClick(option.key)}
                                className="flex-1 text-left p-2 flex items-start gap-2 cursor-pointer"
                              >
                                <span
                                  className={`w-5 h-5 rounded-md font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 ${
                                    isRevealed && isCorrect
                                      ? 'bg-emerald-300 text-emerald-950'
                                      : isRevealed && isSelected && !isCorrect
                                      ? 'bg-rose-300 text-rose-950'
                                      : isSelected
                                      ? 'bg-sky-300 text-sky-950'
                                      : 'bg-pink-100/80 text-pink-900'
                                  }`}
                                >
                                  {option.key}
                                </span>

                                <span
                                  className={`font-medium text-slate-800 text-xs sm:text-[13px] leading-snug flex-1 ${
                                    isStruck && !isRevealed
                                      ? 'line-through text-slate-400'
                                      : ''
                                  }`}
                                >
                                  {option.text}
                                </span>
                              </button>

                              <div className="flex items-center pr-2 shrink-0">
                                {!isRevealed ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleStrikeOption(option.key);
                                    }}
                                    className={`p-1 rounded text-xs transition-colors cursor-pointer ${
                                      isStruck
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                    }`}
                                    title="Tachar distractor"
                                  >
                                    <Scissors className="w-3.5 h-3.5" />
                                  </button>
                                ) : isCorrect ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                                ) : (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDiscardModalOpt({
                                          key: option.key,
                                          text: option.text,
                                        });
                                      }}
                                      title="¿Por qué es falsa? (IA)"
                                      className="px-1.5 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-900 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                      <Sparkles className="w-3 h-3 text-rose-600" />
                                      <span className="hidden sm:inline">¿Por qué es falsa?</span>
                                    </button>
                                    {isSelected && (
                                      <XCircle className="w-4 h-4 text-rose-600" />
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Barra de Herramientas IA a Demanda (Ahorro Inteligente de Tokens) */}
                    {isRevealed && (
                      <div className="p-2 rounded-xl bg-purple-50/70 border border-purple-200/80 flex flex-wrap items-center justify-between gap-1.5 font-ui">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-purple-950">
                          <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                          <span>IA a Demanda:</span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setIsTutorOpen(true)}
                            title="Preguntar dudas médicas concretas al Tutor Clínico IA"
                            className="px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 border border-sky-300 text-[11px] font-bold text-sky-950 flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-sky-700" />
                            <span>Tutor IA</span>
                            {tutorCaseCount > 0 && (
                              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-sky-200 text-sky-900 border border-sky-400 text-[10px] font-bold">
                                {tutorCaseCount}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsMnemonicOpen(true)}
                            title="Generar regla mnemotécnica para memorizar este caso"
                            className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-[11px] font-bold text-amber-950 flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Brain className="w-3.5 h-3.5 text-amber-800" />
                            <span>Mnemotecnia IA</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsDiffDiagOpen(true)}
                            title="Comparar dos opciones dudosas y ver en qué se diferencian"
                            className="px-2.5 py-1 rounded-lg bg-violet-100 hover:bg-violet-200 border border-violet-300 text-[11px] font-bold text-violet-950 flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Scale className="w-3.5 h-3.5 text-violet-700" />
                            <span>Diferencial IA</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 font-ui">
                      {!isRevealed ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={handleSkipAndAnalyze}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-pink-200 bg-white hover:bg-pink-50 text-pink-950 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <MinusCircle className="w-3.5 h-3.5 text-pink-500" />
                            En Blanco
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsTutorOpen(true)}
                            title="Consultar dudas médicas de este caso al Tutor IA"
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-sky-300 bg-sky-100 hover:bg-sky-200 text-sky-950 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-sky-700" />
                            <span>Tutor IA</span>
                            {tutorCaseCount > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full bg-sky-200 text-sky-900 border border-sky-400 text-[10px] font-bold">
                                {tutorCaseCount}
                              </span>
                            )}
                          </button>

                          {!isPostItOpen && !hasQuickNote && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsPostItOpen(true);
                                window.setTimeout(
                                  () => postItInputRef.current?.focus(),
                                  60
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-amber-300 bg-amber-100/85 hover:bg-amber-200/80 text-amber-950 transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <StickyNote className="w-3.5 h-3.5 text-amber-800" />
                              Nota Rápida
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleHorizontalSwipeToggle(1)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-100/90 hover:bg-pink-200/80 border border-pink-200 text-[10px] text-pink-950 font-bold cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            Volver a Disección
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsTutorOpen(true)}
                            title="Preguntar dudas médicas al Tutor IA"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 border border-sky-300 text-[10px] text-sky-950 font-bold cursor-pointer shadow-2xs"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-sky-700" />
                            <span>Tutor IA</span>
                            {tutorCaseCount > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full bg-sky-200 text-sky-900 border border-sky-400 text-[9px] font-bold">
                                {tutorCaseCount}
                              </span>
                            )}
                          </button>
                        </div>
                      )}

                      {!isRevealed && (
                        <button
                          type="button"
                          onClick={() => {
                            onToggleReveal();
                            setHighlightCluesInVignette(true);
                            setLastDissectionNode('recognition');
                            setFloatingNode('recognition');
                          }}
                          className="px-3 py-1 rounded-lg text-[11px] font-bold bg-pink-200 hover:bg-pink-300 text-pink-950 transition-colors cursor-pointer"
                        >
                          Corregir y Diseccionar
                        </button>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                /* MODO DISECCIÓN EN PANTALLA DE TELÉFONO */
                <div className="space-y-2">
                  {floatingNode === 'clues' ? (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 max-h-[18vh] overflow-y-auto">
                      <p className="text-slate-800 text-xs leading-relaxed">
                        {renderedVignette}
                      </p>
                    </div>
                  ) : null}

                  <div className="p-2.5 rounded-xl bg-pink-50/60 border border-pink-200/80 space-y-2">
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-pink-700 mt-0.5 shrink-0" />
                      <p className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                        {data.question}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-pink-200/60">
                      {selectedOption &&
                        selectedOption !== data.correctAnswerKey &&
                        selectedOptionObj && (
                          <div className="p-2 rounded-lg bg-rose-100/90 border border-rose-200 flex items-start gap-2 text-xs text-rose-950">
                            <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold font-ui">
                                Tu respuesta ({selectedOptionObj.key}):{' '}
                              </span>
                              <span>{selectedOptionObj.text}</span>
                            </div>
                          </div>
                        )}

                      {correctOptionObj && (
                        <div className="p-2 rounded-lg bg-emerald-100/90 border border-emerald-200 flex items-start gap-2 text-xs text-emerald-950">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold font-ui">
                              Respuesta correcta ({correctOptionObj.key}):{' '}
                            </span>
                            <span>{correctOptionObj.text}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-0.5 flex items-center justify-center font-ui">
                      <button
                        type="button"
                        onClick={() => handleHorizontalSwipeToggle(-1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-pink-100/70 border border-pink-200 text-[10px] text-pink-950 font-bold cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        Ver Claves A–D
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Desplegable de Disección justo debajo de la pregunta/respuesta sin taparla */}
        <AnimatePresence>
          {floatingNode && data.surgicalAnalysis && (
            <SurgicalAnalysisPanel
              data={data}
              activeNode={floatingNode}
              onChangeNode={setFloatingNode}
              onClose={() => setFloatingNode(null)}
              selectedOption={selectedOption}
              highlightCluesInVignette={highlightCluesInVignette}
              onToggleHighlightClues={() =>
                setHighlightCluesInVignette((prev) => !prev)
              }
              activeClueQuote={activeClueQuote}
              onSelectClueQuote={setActiveClueQuote}
              onOpenDiscardModal={(key, text) =>
                setDiscardModalOpt({ key, text })
              }
              onOpenMnemonicModal={() => setIsMnemonicOpen(true)}
            />
          )}
        </AnimatePresence>

        {/* Barra inferior gestual pura: Indicador de progreso táctil (tap) + gesto swipe lateral sin botones de flecha */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-pink-50/70 border border-pink-100 text-xs text-slate-600 select-none font-ui">
          <div className="flex items-center gap-1 min-w-0 flex-1">
            {Array.from({ length: totalQuestions }).map((_, idx) => {
              const isCurrent = idx + 1 === questionNumber;
              const status = questionStatuses[idx] || 'unanswered';
              let dotClass = 'bg-pink-200/80 hover:bg-pink-300';
              if (status === 'correct') {
                dotClass = 'bg-emerald-400';
              } else if (status === 'incorrect') {
                dotClass = 'bg-rose-400';
              } else if (status === 'skipped') {
                dotClass = 'bg-amber-400';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onJumpToQuestion?.(idx)}
                  title={`Toca para ir al Caso ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${dotClass} ${
                    isCurrent
                      ? 'w-7 ring-2 ring-pink-400/80 bg-pink-500'
                      : 'w-2.5'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-[10px] text-pink-950/80 font-semibold whitespace-nowrap flex items-center gap-1">
            <ArrowLeftRight className="w-3 h-3 text-pink-600" />
            Desliza ↔ para cambiar pregunta
          </span>
        </div>
      </article>

      {/* 4 RECUADROS FLOTANTES INDEPENDIENTES EN LA PARTE INFERIOR */}
      {data.surgicalAnalysis && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.25rem)] max-w-md pointer-events-none font-ui">
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {dissectionNodes.map(
              ({ id, title, pastelBg, pastelActive, Icon }) => {
                const isActive = floatingNode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleFloatingNode(id)}
                    className={`pointer-events-auto group relative flex flex-col items-center justify-center py-2 px-1.5 rounded-2xl border-2 backdrop-blur-md shadow-lg transition-all duration-150 cursor-pointer ${
                      isActive
                        ? pastelActive
                        : `${pastelBg} bg-white/95 hover:-translate-y-1 hover:shadow-xl`
                    }`}
                  >
                    <Icon className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-150 group-hover:scale-110" />
                    <span className="text-[10px] sm:text-[11px] font-bold mt-1 tracking-tight whitespace-nowrap">
                      {title}
                    </span>
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: ¿Por qué es falsa esta opción? */}
      {discardModalOpt && (
        <OptionDiscardModal
          isOpen={Boolean(discardModalOpt)}
          onClose={() => setDiscardModalOpt(null)}
          vignette={data.vignette}
          leadIn={data.question}
          optionKey={discardModalOpt.key}
          optionText={discardModalOpt.text}
          correctKey={data.correctAnswerKey}
          correctText={
            data.options.find((o) => o.key === data.correctAnswerKey)?.text || ''
          }
          onSaveToFavorites={onToggleFavorite}
        />
      )}

      {/* PANEL DESLIZANTE INFERIOR: Tutor IA Clínico para dudas concretas */}
      <ClinicalTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        vignette={data.vignette}
        leadIn={data.question}
        correctAnswerKey={data.correctAnswerKey}
        explanation={data.explanation}
        questionNumber={questionNumber}
        onNavigateToQuestion={onJumpToQuestion}
      />

      {/* MODAL 3: Generador de Mnemotecnias Clínicas Personalizadas */}
      <MnemonicModal
        isOpen={isMnemonicOpen}
        onClose={() => setIsMnemonicOpen(false)}
        topic={data.surgicalAnalysis?.questionType || 'Caso Clínico MIR'}
        clinicalConcept={data.surgicalAnalysis?.whatItSeeks || data.question}
        question={data.question}
        correctAnswerText={
          data.options.find((o) => o.key === data.correctAnswerKey)?.text || ''
        }
        mirPearl={data.surgicalAnalysis?.mirPearl || ''}
        onSaveToFavorites={onToggleFavorite}
      />

      {/* MODAL 4: Comparador de Diagnóstico Diferencial */}
      <DifferentialDiagModal
        isOpen={isDiffDiagOpen}
        onClose={() => setIsDiffDiagOpen(false)}
        vignette={data.vignette}
        options={data.options}
        correctAnswerKey={data.correctAnswerKey}
      />
    </div>
  );
};

export default QuestionDisplay;
