import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Lightbulb,
  Compass,
  Layers,
  Clock,
  Eye,
  Heart,
  Play,
  Stethoscope,
  Target,
} from 'lucide-react';
import { FavoriteQuestionEntry, SrsRating, QuestionData } from '../types';

interface FlashcardViewProps {
  favorites: FavoriteQuestionEntry[];
  onRateCard: (id: string, rating: SrsRating) => void;
  onPracticeInPizarra: (questions: QuestionData[], startIndex?: number) => void;
  onGoToPizarra: () => void;
}

interface CanvaCardPalette {
  id: string;
  outerFront: string;
  outerBack: string;
  badge: string;
  iconBox: string;
  accentPill: string;
  questionBox: string;
  questionLabel: string;
  optionBadge: string;
  deckChipActive: string;
  deckChipIdle: string;
}

const CANVA_CARD_PALETTES: CanvaCardPalette[] = [
  {
    id: 'violet',
    outerFront: 'bg-violet-100/85 border-violet-200 hover:border-violet-300',
    outerBack: 'bg-emerald-100/85 border-emerald-200 hover:border-emerald-300',
    badge: 'bg-white/90 text-violet-950 border-violet-200',
    iconBox: 'bg-white/90 border-violet-200 text-violet-700',
    accentPill: 'bg-violet-200/90 text-violet-950 border-violet-300',
    questionBox: 'bg-sky-100/85 border-sky-200',
    questionLabel: 'text-sky-900',
    optionBadge: 'bg-violet-100 text-violet-950 border-violet-200',
    deckChipActive: 'bg-violet-200 border-violet-400 text-violet-950 shadow-2xs',
    deckChipIdle: 'bg-violet-100/75 border-violet-200 text-violet-900 hover:bg-violet-100',
  },
  {
    id: 'sky',
    outerFront: 'bg-sky-100/85 border-sky-200 hover:border-sky-300',
    outerBack: 'bg-emerald-100/85 border-emerald-200 hover:border-emerald-300',
    badge: 'bg-white/90 text-sky-950 border-sky-200',
    iconBox: 'bg-white/90 border-sky-200 text-sky-700',
    accentPill: 'bg-sky-200/90 text-sky-950 border-sky-300',
    questionBox: 'bg-violet-100/85 border-violet-200',
    questionLabel: 'text-violet-900',
    optionBadge: 'bg-sky-100 text-sky-950 border-sky-200',
    deckChipActive: 'bg-sky-200 border-sky-400 text-sky-950 shadow-2xs',
    deckChipIdle: 'bg-sky-100/75 border-sky-200 text-sky-900 hover:bg-sky-100',
  },
  {
    id: 'rose',
    outerFront: 'bg-rose-100/85 border-rose-200 hover:border-rose-300',
    outerBack: 'bg-emerald-100/85 border-emerald-200 hover:border-emerald-300',
    badge: 'bg-white/90 text-rose-950 border-rose-200',
    iconBox: 'bg-white/90 border-rose-200 text-rose-700',
    accentPill: 'bg-rose-200/90 text-rose-950 border-rose-300',
    questionBox: 'bg-amber-100/85 border-amber-200',
    questionLabel: 'text-amber-900',
    optionBadge: 'bg-rose-100 text-rose-950 border-rose-200',
    deckChipActive: 'bg-rose-200 border-rose-400 text-rose-950 shadow-2xs',
    deckChipIdle: 'bg-rose-100/75 border-rose-200 text-rose-900 hover:bg-rose-100',
  },
  {
    id: 'amber',
    outerFront: 'bg-amber-100/85 border-amber-200 hover:border-amber-300',
    outerBack: 'bg-emerald-100/85 border-emerald-200 hover:border-emerald-300',
    badge: 'bg-white/90 text-amber-950 border-amber-200',
    iconBox: 'bg-white/90 border-amber-200 text-amber-700',
    accentPill: 'bg-amber-200/90 text-amber-950 border-amber-300',
    questionBox: 'bg-violet-100/85 border-violet-200',
    questionLabel: 'text-violet-900',
    optionBadge: 'bg-amber-100 text-amber-950 border-amber-200',
    deckChipActive: 'bg-amber-200 border-amber-400 text-amber-950 shadow-2xs',
    deckChipIdle: 'bg-amber-100/75 border-amber-200 text-amber-900 hover:bg-amber-100',
  },
  {
    id: 'pink',
    outerFront: 'bg-pink-100/85 border-pink-200 hover:border-pink-300',
    outerBack: 'bg-emerald-100/85 border-emerald-200 hover:border-emerald-300',
    badge: 'bg-white/90 text-pink-950 border-pink-200',
    iconBox: 'bg-white/90 border-pink-200 text-pink-700',
    accentPill: 'bg-pink-200/90 text-pink-950 border-pink-300',
    questionBox: 'bg-sky-100/85 border-sky-200',
    questionLabel: 'text-sky-900',
    optionBadge: 'bg-pink-100 text-pink-950 border-pink-200',
    deckChipActive: 'bg-pink-200 border-pink-400 text-pink-950 shadow-2xs',
    deckChipIdle: 'bg-pink-100/75 border-pink-200 text-pink-900 hover:bg-pink-100',
  },
];

const OPTION_PASTEL_STYLES = [
  {
    card: 'bg-white/90 border-sky-200 hover:bg-sky-50/90',
    keyBadge: 'bg-sky-100 text-sky-950 border-sky-200',
  },
  {
    card: 'bg-white/90 border-violet-200 hover:bg-violet-50/90',
    keyBadge: 'bg-violet-100 text-violet-950 border-violet-200',
  },
  {
    card: 'bg-white/90 border-amber-200 hover:bg-amber-50/90',
    keyBadge: 'bg-amber-100 text-amber-950 border-amber-200',
  },
  {
    card: 'bg-white/90 border-rose-200 hover:bg-rose-50/90',
    keyBadge: 'bg-rose-100 text-rose-950 border-rose-200',
  },
];

const SRS_BUTTONS: {
  rating: SrsRating;
  label: string;
  intervalHint: string;
  cardStyle: string;
  badgeStyle: string;
}[] = [
  {
    rating: 'again',
    label: 'Otra vez',
    intervalHint: '< 10m',
    cardStyle:
      'bg-rose-100/90 hover:bg-rose-200/90 text-rose-950 border-2 border-rose-200 hover:border-rose-300',
    badgeStyle: 'bg-white/90 text-rose-900 border border-rose-200',
  },
  {
    rating: 'hard',
    label: 'Difícil',
    intervalHint: '1 día',
    cardStyle:
      'bg-amber-100/90 hover:bg-amber-200/90 text-amber-950 border-2 border-amber-200 hover:border-amber-300',
    badgeStyle: 'bg-white/90 text-amber-900 border border-amber-200',
  },
  {
    rating: 'good',
    label: 'Bien',
    intervalHint: '3 días',
    cardStyle:
      'bg-sky-100/90 hover:bg-sky-200/90 text-sky-950 border-2 border-sky-200 hover:border-sky-300',
    badgeStyle: 'bg-white/90 text-sky-900 border border-sky-200',
  },
  {
    rating: 'easy',
    label: 'Fácil',
    intervalHint: '7+ días',
    cardStyle:
      'bg-emerald-100/90 hover:bg-emerald-200/90 text-emerald-950 border-2 border-emerald-200 hover:border-emerald-300',
    badgeStyle: 'bg-white/90 text-emerald-900 border border-emerald-200',
  },
];

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  favorites,
  onRateCard,
  onPracticeInPizarra,
  onGoToPizarra,
}) => {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showPivotHintOnFront, setShowPivotHintOnFront] =
    useState<boolean>(false);
  const [filterDueOnly, setFilterDueOnly] = useState<boolean>(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState<number>(0);

  const nowMs = Date.now();

  const dueFavorites = useMemo(() => {
    return favorites.filter((f) => {
      if (!f.nextReviewISO) return true;
      return new Date(f.nextReviewISO).getTime() <= nowMs;
    });
  }, [favorites, nowMs]);

  const activeDeck = useMemo(() => {
    if (filterDueOnly && dueFavorites.length > 0) {
      return dueFavorites;
    }
    return favorites;
  }, [favorites, dueFavorites, filterDueOnly]);

  if (favorites.length === 0) {
    return (
      <div className="max-w-md mx-auto bg-violet-100/85 rounded-3xl border-2 border-violet-200 p-6 text-center space-y-3.5 shadow-2xs">
        <div className="w-12 h-12 rounded-2xl bg-white/90 border-2 border-violet-200 flex items-center justify-center mx-auto shadow-2xs">
          <Layers className="w-6 h-6 text-violet-700" />
        </div>
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 border border-violet-200 text-[10px] font-bold uppercase tracking-wider text-violet-900 font-ui">
            <Heart className="w-3 h-3 text-rose-500 fill-rose-400" />
            Repetición Espaciada MIR
          </span>
          <h2 className="text-base font-bold text-violet-950 font-elegant pt-1">
            Tu Mazo de Flashcards está vacío
          </h2>
          <p className="text-xs text-violet-900/80 max-w-xs mx-auto font-elegant leading-relaxed">
            Marca preguntas con el botón <strong>Guardar ♥</strong> en la Pizarra
            para transformarlas automáticamente en tarjetas pastel de repetición
            espaciada.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPizarra}
          className="px-4 py-2.5 rounded-2xl bg-pink-200/90 hover:bg-pink-300/90 text-pink-950 font-bold text-xs border-2 border-pink-300 transition-all hover:-translate-y-0.5 cursor-pointer font-ui shadow-2xs"
        >
          Ir a la Pizarra Clínica
        </button>
      </div>
    );
  }

  const totalCards = activeDeck.length;
  const safeIndex = Math.min(
    Math.max(0, currentIndex),
    Math.max(0, totalCards - 1)
  );
  const currentCard = activeDeck[safeIndex];
  const q = currentCard.questionData;
  const s = q.surgicalAnalysis;
  const correctOpt = q.options.find((o) => o.key === q.correctAnswerKey);
  const pivotClue = s?.clinicalClues?.find(
    (c) => c.category === 'pivote_diagnostico'
  );
  const activePalette =
    CANVA_CARD_PALETTES[safeIndex % CANVA_CARD_PALETTES.length];

  const handleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setShowPivotHintOnFront(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : totalCards - 1));
  };

  const handleNextCard = () => {
    setIsFlipped(false);
    setShowPivotHintOnFront(false);
    setCurrentIndex((prev) => (prev < totalCards - 1 ? prev + 1 : 0));
  };

  const handleSelectRating = (rating: SrsRating) => {
    onRateCard(currentCard.id, rating);
    setSessionReviewedCount((prev) => prev + 1);
    setIsFlipped(false);
    setShowPivotHintOnFront(false);
    if (safeIndex < totalCards - 1) {
      setCurrentIndex(safeIndex + 1);
    } else {
      setCurrentIndex(0);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-2.5 select-none">
      {/* Cabecera Bento Canva-Style con tarjetas pastel redondeadas */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 font-ui">
        {/* Tarjeta Pastel 1: Estado del Mazo */}
        <div className="sm:col-span-7 bg-violet-100/85 border-2 border-violet-200 rounded-2xl p-3 shadow-2xs flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/90 border border-violet-200 flex items-center justify-center shrink-0 shadow-2xs">
              <Layers className="w-4 h-4 text-violet-700" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-violet-900 bg-white/85 px-2 py-0.5 rounded-lg border border-violet-200">
                  Mazo SRS
                </span>
                <span className="text-[10px] font-mono font-bold text-emerald-950 bg-emerald-100/90 px-2 py-0.5 rounded-lg border border-emerald-200">
                  Hoy: {sessionReviewedCount}
                </span>
              </div>
              <h1 className="text-xs sm:text-sm font-bold text-violet-950 truncate font-elegant mt-0.5">
                Tarjeta {safeIndex + 1} de {totalCards} · {currentCard.specialty}
              </h1>
            </div>
          </div>
        </div>

        {/* Tarjeta Pastel 2: Acciones Rápidas (Filtro Pendientes + Abrir en Pizarra) */}
        <div className="sm:col-span-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setFilterDueOnly((prev) => !prev);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`rounded-2xl border-2 p-2.5 text-left transition-all hover:-translate-y-0.5 cursor-pointer shadow-2xs flex flex-col justify-between ${
              filterDueOnly
                ? 'bg-amber-100/90 border-amber-300 text-amber-950'
                : 'bg-sky-100/85 border-sky-200 hover:bg-sky-200/75 text-sky-950'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div
                className={`w-7 h-7 rounded-xl bg-white/90 border flex items-center justify-center ${
                  filterDueOnly ? 'border-amber-200' : 'border-sky-200'
                }`}
              >
                <Clock
                  className={`w-3.5 h-3.5 ${
                    filterDueOnly ? 'text-amber-700' : 'text-sky-700'
                  }`}
                />
              </div>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-white/85">
                {filterDueOnly ? dueFavorites.length : favorites.length}
              </span>
            </div>
            <div className="mt-1">
              <span className="block text-[11px] font-bold leading-tight">
                {filterDueOnly ? 'Pendientes' : 'Ver Todas'}
              </span>
              <span className="block text-[9px] opacity-75">
                {filterDueOnly ? 'Por vencer hoy' : 'Mazo completo'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              onPracticeInPizarra(
                activeDeck.map((f) => f.questionData),
                safeIndex
              )
            }
            className="rounded-2xl border-2 bg-rose-100/85 hover:bg-rose-200/80 border-rose-200 text-rose-950 p-2.5 text-left transition-all hover:-translate-y-0.5 cursor-pointer shadow-2xs flex flex-col justify-between"
            title="Practicar esta tarjeta en la Pizarra"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-7 h-7 rounded-xl bg-white/90 border border-rose-200 flex items-center justify-center">
                <Play className="w-3.5 h-3.5 text-rose-700 fill-rose-700" />
              </div>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-white/85 text-rose-900">
                Test
              </span>
            </div>
            <div className="mt-1">
              <span className="block text-[11px] font-bold leading-tight">
                En Pizarra
              </span>
              <span className="block text-[9px] text-rose-900/75">
                Modo interactivo
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Carrusel de mini-tarjetas pastel del mazo para salto directo */}
      {totalCards > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 font-ui">
          {activeDeck.map((item, idx) => {
            const chipPalette =
              CANVA_CARD_PALETTES[idx % CANVA_CARD_PALETTES.length];
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setShowPivotHintOnFront(false);
                  setCurrentIndex(idx);
                }}
                className={`px-2.5 py-1.5 rounded-2xl border-2 text-[10px] font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  isCurrent
                    ? chipPalette.deckChipActive
                    : chipPalette.deckChipIdle
                }`}
              >
                <span className="w-4 h-4 rounded-lg bg-white/90 flex items-center justify-center font-mono text-[10px]">
                  {idx + 1}
                </span>
                <span className="max-w-[92px] truncate">{item.specialty}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tarjeta Flashcard Principal estilo Canva Pastel con esquinas redondeadas */}
      <div className="relative">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${currentCard.id}-${isFlipped ? 'back' : 'front'}`}
            initial={{ opacity: 0, rotateY: isFlipped ? -10 : 10, scale: 0.98 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={handleFlip}
            role="button"
            tabIndex={0}
            aria-label={
              isFlipped
                ? 'Reverso de Flashcard: Disección Quirúrgica. Haz clic para volver al caso clínico'
                : 'Anverso de Flashcard: Caso Clínico y Pregunta. Haz clic para voltear a la disección quirúrgica'
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleFlip();
              }
            }}
            className={`w-full rounded-3xl border-2 p-3.5 sm:p-4 shadow-2xs transition-all cursor-pointer space-y-3 font-elegant ${
              isFlipped ? activePalette.outerBack : activePalette.outerFront
            }`}
          >
            {/* Cabecera estilo Canva con icono en caja blanca redondeada */}
            <div className="flex items-center justify-between gap-2 font-ui">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs ${
                    isFlipped
                      ? 'bg-white/90 border-emerald-200 text-emerald-700'
                      : activePalette.iconBox
                  }`}
                >
                  {isFlipped ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Stethoscope className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-xl border text-[10px] font-bold truncate ${activePalette.badge}`}
                    >
                      {currentCard.specialty}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-xl text-[10px] font-bold border ${
                        isFlipped
                          ? 'bg-white/90 text-emerald-950 border-emerald-300'
                          : activePalette.accentPill
                      }`}
                    >
                      {isFlipped ? 'REVERSO · DISECCIÓN' : 'ANVERSO · CASO MIR'}
                    </span>
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-2xl bg-white/90 text-slate-800 border border-white/80 shadow-2xs text-[10px] font-bold shrink-0">
                <RotateCw className="w-3 h-3 text-pink-600" />
                Voltear
              </span>
            </div>

            {!isFlipped ? (
              /* ANVERSO CANVA: Viñeta en tarjeta blanca redondeada + Pregunta en tarjeta pastel + Opciones pastel */
              <div className="space-y-2.5">
                {/* Viñeta Clínica */}
                <div className="bg-white/92 rounded-2xl border-2 border-white/90 p-3.5 shadow-2xs text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                  {q.vignette}
                </div>

                {/* Bloque de Pregunta en tarjeta pastel redondeada */}
                <div
                  className={`p-3 rounded-2xl border-2 shadow-2xs space-y-1 ${activePalette.questionBox}`}
                >
                  <div className="flex items-center gap-1.5 font-ui">
                    <span className="w-5 h-5 rounded-lg bg-white/90 flex items-center justify-center">
                      <Target className="w-3 h-3 text-slate-700" />
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide ${activePalette.questionLabel}`}
                    >
                      Pregunta · {s?.questionType || 'Caso Clínico MIR'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                    {q.question}
                  </p>
                </div>

                {/* Opciones en tarjetas redondeadas con chips pastel */}
                <div className="grid grid-cols-1 gap-1.5">
                  {q.options.map((opt, idx) => {
                    const optStyle =
                      OPTION_PASTEL_STYLES[idx % OPTION_PASTEL_STYLES.length];
                    return (
                      <div
                        key={opt.key}
                        className={`px-3 py-2 rounded-2xl border-2 text-xs text-slate-800 flex items-start gap-2.5 transition-colors shadow-2xs ${optStyle.card}`}
                      >
                        <span
                          className={`font-mono font-bold text-[11px] px-2 py-0.5 rounded-xl border shrink-0 ${optStyle.keyBadge}`}
                        >
                          {opt.key}
                        </span>
                        <span className="leading-snug font-medium">
                          {opt.text}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Pista Pivote estilo chip Canva pastel */}
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    if (pivotClue) {
                      setShowPivotHintOnFront((prev) => !prev);
                    }
                  }}
                  className="pt-0.5 flex items-center justify-between gap-2 font-ui flex-wrap"
                >
                  {pivotClue ? (
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-2xl text-[10px] font-bold bg-emerald-100/90 hover:bg-emerald-200/90 text-emerald-950 border-2 border-emerald-200 flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                    >
                      <span className="w-4 h-4 rounded-lg bg-white/90 flex items-center justify-center">
                        <Eye className="w-2.5 h-2.5 text-emerald-700" />
                      </span>
                      <span>
                        {showPivotHintOnFront
                          ? `Pivote: “${pivotClue.quote}”`
                          : 'Ver pista pivote'}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <span className="text-[10px] font-bold text-slate-700 bg-white/80 px-2.5 py-1 rounded-xl border border-white">
                    Toca la tarjeta para ver la disección →
                  </span>
                </div>
              </div>
            ) : (
              /* REVERSO CANVA: Tarjetas pastel independientes con esquinas redondeadas e iconos en cajas blancas */
              <div className="space-y-2.5">
                {correctOpt && (
                  <div className="p-3.5 rounded-2xl bg-white/92 border-2 border-emerald-300 shadow-2xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-ui">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase text-emerald-950">
                        <span className="w-6 h-6 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                        </span>
                        Respuesta Correcta · Opción {correctOpt.key}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200">
                        {s?.questionType || 'Clave MIR'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-emerald-950 leading-snug">
                      {correctOpt.text}
                    </p>
                  </div>
                )}

                {s && (
                  <div className="grid grid-cols-1 gap-2">
                    {/* Tarjeta Pastel Violeta: Qué busca el Tribunal MIR */}
                    <div className="p-3 rounded-2xl bg-violet-100/90 border-2 border-violet-200 shadow-2xs space-y-1.5">
                      <div className="flex items-center gap-2 font-ui">
                        <div className="w-7 h-7 rounded-xl bg-white/90 border border-violet-200 flex items-center justify-center shrink-0">
                          <Target className="w-3.5 h-3.5 text-violet-700" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-violet-950">
                          Qué busca el Tribunal MIR
                        </span>
                      </div>
                      <p className="text-xs text-violet-950/90 leading-relaxed bg-white/75 p-2.5 rounded-xl border border-violet-200/60">
                        {s.whatItSeeks}
                      </p>
                    </div>

                    {/* Tarjeta Pastel Sky: Enfoque Quirúrgico */}
                    <div className="p-3 rounded-2xl bg-sky-100/90 border-2 border-sky-200 shadow-2xs space-y-1.5">
                      <div className="flex items-center gap-2 font-ui">
                        <div className="w-7 h-7 rounded-xl bg-white/90 border border-sky-200 flex items-center justify-center shrink-0">
                          <Compass className="w-3.5 h-3.5 text-sky-700" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-sky-950">
                          Enfoque Quirúrgico y Descarte
                        </span>
                      </div>
                      <p className="text-xs text-sky-950/90 leading-relaxed bg-white/75 p-2.5 rounded-xl border border-sky-200/60">
                        {s.howToApproach}
                      </p>
                    </div>

                    {/* Tarjeta Pastel Ámbar: Perla MIR de Retención */}
                    <div className="p-3 rounded-2xl bg-amber-100/90 border-2 border-amber-200 shadow-2xs space-y-1.5">
                      <div className="flex items-center gap-2 font-ui">
                        <div className="w-7 h-7 rounded-xl bg-white/90 border border-amber-200 flex items-center justify-center shrink-0">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-700" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-amber-950">
                          Perla MIR de Retención
                        </span>
                      </div>
                      <p className="text-xs font-bold text-amber-950 leading-relaxed bg-white/80 p-2.5 rounded-xl border border-amber-200/70">
                        {s.mirPearl}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Panel inferior de Calificación SRS con botones Canva-style pastel redondeados */}
      <div className="bg-pink-100/75 rounded-3xl border-2 border-pink-200 p-3.5 shadow-2xs space-y-2.5 font-ui">
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="font-bold text-pink-950 flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-xl bg-white/90 border border-pink-200 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            </span>
            <span>Califica tu retención para agendar el repaso:</span>
          </span>
          {currentCard.srsIntervalDays ? (
            <span className="font-mono text-pink-950 font-bold bg-white/85 px-2 py-0.5 rounded-xl border border-pink-200">
              Intervalo: {currentCard.srsIntervalDays}d
            </span>
          ) : (
            <span className="font-mono text-pink-900/80 font-semibold bg-white/85 px-2 py-0.5 rounded-xl border border-pink-200">
              Nueva
            </span>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {SRS_BUTTONS.map((btn) => (
            <button
              key={btn.rating}
              type="button"
              onClick={() => handleSelectRating(btn.rating)}
              className={`p-2 rounded-2xl text-center transition-all hover:-translate-y-0.5 cursor-pointer shadow-2xs flex flex-col items-center justify-center gap-1 ${btn.cardStyle}`}
            >
              <span className="block text-xs font-bold leading-tight">
                {btn.label}
              </span>
              <span
                className={`inline-block font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-lg ${btn.badgeStyle}`}
              >
                {btn.intervalHint}
              </span>
            </button>
          ))}
        </div>

        {/* Controles de navegación redondeados estilo pastel */}
        <div className="flex items-center justify-between pt-1.5 border-t border-pink-200/70 text-xs gap-2">
          <button
            type="button"
            onClick={handlePrevCard}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-2xl font-bold text-violet-950 bg-violet-100/90 hover:bg-violet-200/90 border-2 border-violet-200 cursor-pointer transition-all hover:-translate-y-0.5 shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            onClick={handleFlip}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl font-bold text-pink-950 bg-white/90 hover:bg-white border-2 border-pink-200 cursor-pointer transition-all hover:-translate-y-0.5 shadow-2xs"
          >
            <RotateCw className="w-3.5 h-3.5 text-pink-600" />
            <span>{isFlipped ? 'Ver Pregunta' : 'Voltear Tarjeta'}</span>
          </button>

          <button
            type="button"
            onClick={handleNextCard}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-2xl font-bold text-sky-950 bg-sky-100/90 hover:bg-sky-200/90 border-2 border-sky-200 cursor-pointer transition-all hover:-translate-y-0.5 shadow-2xs"
          >
            <span>Siguiente</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FlashcardView;
