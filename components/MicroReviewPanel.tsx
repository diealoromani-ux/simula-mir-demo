import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Brain,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Heart,
  ArrowUpRight,
  Compass,
  X,
} from 'lucide-react';
import { QuestionData, UserQuestionState } from '../types';

interface MicroReviewPanelProps {
  questions: QuestionData[];
  userStates: Record<number, UserQuestionState>;
  specialty: string | null;
  favoriteQuestionTexts: string[];
  onToggleFavoriteQuestion: (q: QuestionData) => void;
  onJumpToQuestion: (index: number) => void;
  onClose?: () => void;
}

interface ChallengingConceptItem {
  questionIndex: number;
  question: QuestionData;
  status: 'wrong' | 'blank' | 'hesitated' | 'mastered_high_yield';
  statusLabel: string;
  badgeStyle: string;
  challengeReason: string;
  coreConcept: string;
  mirPearl: string;
  keyAlgorithmStep: string;
  pivotClue?: string;
}

export const MicroReviewPanel: React.FC<MicroReviewPanelProps> = ({
  questions,
  userStates,
  specialty,
  favoriteQuestionTexts,
  onToggleFavoriteQuestion,
  onJumpToQuestion,
  onClose,
}) => {
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);

  // Identificar y priorizar automáticamente los conceptos más retadores del bloque
  const challengingConcepts = useMemo<ChallengingConceptItem[]>(() => {
    const items: (ChallengingConceptItem & { priorityWeight: number })[] =
      questions.map((q, idx) => {
        const st = userStates[idx];
        const s = q.surgicalAnalysis;
        const selected = st?.selectedOption;
        const isSkipped = st?.isSkipped || !selected;
        const isCorrect = !isSkipped && selected === q.correctAnswerKey;
        const struckCount = st?.struckOptions?.length || 0;

        const chosenBreakdown = s?.optionBreakdowns?.find(
          (b) => b.key === selected
        );
        const correctOpt = q.options.find((o) => o.key === q.correctAnswerKey);
        const pivotClueObj = s?.clinicalClues?.find(
          (c) => c.category === 'pivote_diagnostico'
        );

        if (!isSkipped && !isCorrect) {
          return {
            questionIndex: idx,
            question: q,
            status: 'wrong',
            priorityWeight: 100,
            statusLabel: `Fallo en Caso #${idx + 1} · Trampa MIR`,
            badgeStyle: 'bg-rose-100 text-rose-900 border-rose-200',
            challengeReason: chosenBreakdown
              ? `Marcaste la opción ${selected} (${chosenBreakdown.distractorRole}): ${chosenBreakdown.tacticalAnalysis}`
              : `Confusión frente al distractor ${selected}. La respuesta correcta era ${q.correctAnswerKey} (${correctOpt?.text || ''}).`,
            coreConcept: s?.whatItSeeks || q.explanation,
            mirPearl: s?.mirPearl || q.explanation,
            keyAlgorithmStep:
              s?.decisionAlgorithm?.[s.decisionAlgorithm.length - 1] ||
              s?.howToApproach ||
              '',
            pivotClue: pivotClueObj?.quote,
          };
        }

        if (isSkipped) {
          return {
            questionIndex: idx,
            question: q,
            status: 'blank',
            priorityWeight: 80,
            statusLabel: `En Blanco en Caso #${idx + 1} · Indecisión`,
            badgeStyle: 'bg-amber-100 text-amber-900 border-amber-200',
            challengeReason: `Dejaste la pregunta en blanco. Para desbloquear este tipo de caso (${s?.questionType || 'MIR'}), fíjate en el dato pivote del enunciado.`,
            coreConcept: s?.whatItSeeks || q.explanation,
            mirPearl: s?.mirPearl || q.explanation,
            keyAlgorithmStep:
              s?.decisionAlgorithm?.[0] || s?.howToApproach || '',
            pivotClue: pivotClueObj?.quote,
          };
        }

        if (struckCount >= 1) {
          return {
            questionIndex: idx,
            question: q,
            status: 'hesitated',
            priorityWeight: 50 + struckCount,
            statusLabel: `Caso #${idx + 1} · Acierto tras descarte`,
            badgeStyle: 'bg-violet-100 text-violet-900 border-violet-200',
            challengeReason: `Acertaste la clave ${q.correctAnswerKey} descartando ${struckCount} opción(es). Conviene fijar el reconocimiento directo.`,
            coreConcept: s?.whatItSeeks || q.explanation,
            mirPearl: s?.mirPearl || q.explanation,
            keyAlgorithmStep:
              s?.decisionAlgorithm?.[s.decisionAlgorithm.length - 1] ||
              s?.howToApproach ||
              '',
            pivotClue: pivotClueObj?.quote,
          };
        }

        return {
          questionIndex: idx,
          question: q,
          status: 'mastered_high_yield',
          priorityWeight: 20,
          statusLabel: `Caso #${idx + 1} · Concepto Clave Consolidado`,
          badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-200',
          challengeReason: `Respondiste correctamente a la primera (${q.correctAnswerKey}). Repaso rápido del concepto discriminante del bloque:`,
          coreConcept: s?.whatItSeeks || q.explanation,
          mirPearl: s?.mirPearl || q.explanation,
          keyAlgorithmStep:
            s?.decisionAlgorithm?.[s.decisionAlgorithm.length - 1] ||
            s?.howToApproach ||
            '',
          pivotClue: pivotClueObj?.quote,
        };
      });

    // Ordenar primero por mayor dificultad detectada (fallos > blancos > dudas > alto rendimiento)
    return items.sort((a, b) => b.priorityWeight - a.priorityWeight);
  }, [questions, userStates]);

  if (challengingConcepts.length === 0) return null;

  const totalSlides = challengingConcepts.length;
  const safeSlide = Math.min(
    Math.max(0, activeSlide),
    Math.max(0, totalSlides - 1)
  );
  const currentItem = challengingConcepts[safeSlide];
  const isFav = favoriteQuestionTexts.includes(currentItem.question.question);

  const criticalCount = challengingConcepts.filter(
    (c) => c.status === 'wrong' || c.status === 'blank'
  ).length;

  const goToSlide = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= totalSlides) return;
    setSlideDirection(nextIdx > safeSlide ? 1 : -1);
    setActiveSlide(nextIdx);
  };

  const handlePrev = () => {
    if (safeSlide > 0) goToSlide(safeSlide - 1);
    else if (totalSlides > 1) goToSlide(totalSlides - 1);
  };

  const handleNext = () => {
    if (safeSlide < totalSlides - 1) goToSlide(safeSlide + 1);
    else if (totalSlides > 1) goToSlide(0);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Panel Smart Learning Micro-Review"
      className="bg-gradient-to-br from-pink-50/95 via-white to-violet-50/90 border border-pink-200 rounded-2xl p-3.5 shadow-sm space-y-2.5 overflow-hidden select-none"
    >
      {/* Cabecera del Micro-Review */}
      <div className="flex items-center justify-between gap-2 border-b border-pink-100 pb-2 font-ui">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-pink-200/80 border border-pink-300 flex items-center justify-center shrink-0">
            <Brain className="w-4 h-4 text-pink-900" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-pink-700">
                Smart Learning · Micro-Review
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-white border border-pink-200 text-[9px] font-mono font-bold text-pink-900">
                {criticalCount > 0
                  ? `${criticalCount} punto(s) crítico(s)`
                  : 'Bloque dominado'}
              </span>
            </div>
            <h2 className="text-xs font-bold text-slate-800 truncate font-elegant">
              Síntesis Inteligente · {specialty || 'Bloque MIR'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {totalSlides > 1 && (
            <div className="flex items-center gap-0.5 bg-white/90 px-1.5 py-0.5 rounded-lg border border-pink-200">
              <button
                type="button"
                onClick={handlePrev}
                className="p-0.5 rounded hover:bg-pink-100 text-slate-700 cursor-pointer"
                title="Concepto anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[10px] font-bold text-slate-700 px-0.5">
                {safeSlide + 1}/{totalSlides}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="p-0.5 rounded hover:bg-pink-100 text-slate-700 cursor-pointer"
                title="Siguiente concepto"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg bg-white/80 hover:bg-rose-50 text-slate-500 hover:text-rose-700 border border-pink-100 cursor-pointer"
              title="Ocultar Micro-Review"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Selector rápido de casos del Micro-Review */}
      {totalSlides > 1 && (
        <div className="flex items-center gap-1.5 flex-wrap font-ui">
          {challengingConcepts.map((item, idx) => {
            const isActive = idx === safeSlide;
            return (
              <button
                key={item.questionIndex}
                type="button"
                onClick={() => goToSlide(idx)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                  isActive
                    ? item.badgeStyle + ' ring-1 ring-pink-300 shadow-2xs'
                    : 'bg-white/80 text-slate-600 border-pink-100 hover:bg-pink-50'
                }`}
              >
                {item.status === 'wrong' || item.status === 'blank' ? (
                  <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />
                ) : (
                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                )}
                <span>Caso #{item.questionIndex + 1}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tarjeta deslizable del concepto retador actual (sin scrollbar) */}
      <div className="relative overflow-hidden font-elegant">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentItem.questionIndex}
            initial={{ opacity: 0, x: slideDirection > 0 ? 28 : -28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: slideDirection > 0 ? -28 : 28 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            drag={totalSlides > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.x < -35) handleNext();
              else if (info.offset.x > 35) handlePrev();
            }}
            className="bg-white/95 rounded-xl border border-pink-100 p-3 space-y-2 cursor-grab active:cursor-grabbing"
          >
            {/* Etiqueta de estado y acciones rápidas */}
            <div className="flex items-center justify-between gap-2 font-ui">
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${currentItem.badgeStyle}`}
              >
                {currentItem.statusLabel}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleFavoriteQuestion(currentItem.question)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer transition-colors ${
                    isFav
                      ? 'bg-pink-200 border-pink-300 text-pink-950'
                      : 'bg-pink-50 border-pink-200 text-pink-800 hover:bg-pink-100'
                  }`}
                >
                  <Heart
                    className={`w-3 h-3 ${
                      isFav ? 'fill-pink-600 text-pink-600' : 'text-pink-500'
                    }`}
                  />
                  <span>{isFav ? 'En Favoritos' : 'Favorita'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToQuestion(currentItem.questionIndex)}
                  className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-violet-100 hover:bg-violet-200 text-violet-950 border border-violet-200 flex items-center gap-0.5 cursor-pointer transition-colors"
                >
                  <span>Ver Caso</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Diagnóstico de por qué fue retador */}
            <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200/70 text-xs text-slate-800 leading-relaxed">
              <strong className="text-rose-950 font-ui text-[10px] uppercase tracking-wide block mb-0.5">
                Diagnóstico Smart Learning:
              </strong>
              {currentItem.challengeReason}
            </div>

            {/* Concepto Nuclear + Dato Pivote */}
            <div className="p-2.5 rounded-xl bg-sky-50/80 border border-sky-200/80 text-xs text-slate-800 leading-relaxed space-y-1">
              <div className="flex items-center justify-between gap-2 font-ui">
                <span className="text-[10px] font-bold uppercase text-sky-900 flex items-center gap-1">
                  <Compass className="w-3 h-3 text-sky-700" />
                  Concepto Crítico a Fijar
                </span>
                {currentItem.pivotClue && (
                  <span className="text-[10px] font-mono bg-white/90 px-1.5 py-0.5 rounded border border-sky-200 text-sky-900 truncate max-w-[160px]">
                    Pivote: “{currentItem.pivotClue}”
                  </span>
                )}
              </div>
              <p>{currentItem.coreConcept}</p>
            </div>

            {/* Perla MIR de Retención Rápida */}
            <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200/90 text-xs text-amber-950 leading-relaxed">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-900 font-ui mb-0.5">
                <Lightbulb className="w-3 h-3 text-amber-700 shrink-0" />
                <span>Micro-Regla de Oro MIR</span>
              </div>
              <p className="font-medium">{currentItem.mirPearl}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Pie de navegación entre conceptos del Micro-Review */}
      {totalSlides > 1 && (
        <div className="flex items-center justify-between pt-0.5 font-ui text-[11px]">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-bold text-slate-600 bg-white hover:bg-pink-100/70 border border-pink-100 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>

          <span className="text-[10px] text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-pink-400" />
            Desliza o usa las flechas
          </span>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-bold text-pink-900 bg-pink-100 hover:bg-pink-200 border border-pink-200 cursor-pointer"
          >
            <span>Siguiente</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </motion.section>
  );
};

export default MicroReviewPanel;
