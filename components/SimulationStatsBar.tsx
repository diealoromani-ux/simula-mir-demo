import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Clock,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Award,
} from 'lucide-react';
import { QuestionData, UserQuestionState } from '../types';

interface SimulationStatsBarProps {
  questions: QuestionData[];
  userStates: Record<number, UserQuestionState>;
  secondsElapsed: number;
  isTimerRunning: boolean;
  isBlockCompleted: boolean;
  onToggleTimer: () => void;
  onResetStats: () => void;
}

export const formatTimerDisplay = (totalSec: number) => {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const SimulationStatsBar: React.FC<SimulationStatsBarProps> = ({
  questions,
  userStates,
  secondsElapsed,
  isTimerRunning,
  isBlockCompleted,
  onToggleTimer,
  onResetStats,
}) => {
  const totalQuestions = questions.length;
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  let completedCount = 0;

  questions.forEach((q, idx) => {
    const state = userStates[idx];
    if (!state || !state.isRevealed) return;
    completedCount += 1;
    if (state.isSkipped || !state.selectedOption) {
      blankCount += 1;
    } else if (state.selectedOption === q.correctAnswerKey) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  });

  const netScore = correctCount - wrongCount / 3;
  const formattedNetScore =
    netScore % 1 === 0 ? netScore.toFixed(0) : netScore.toFixed(2);
  const progressPercent =
    totalQuestions > 0 ? Math.round((completedCount / totalQuestions) * 100) : 0;

  const recommendedTotalSeconds = totalQuestions * 65;
  const avgSecondsPerCompleted =
    completedCount > 0
      ? Math.round(secondsElapsed / completedCount)
      : secondsElapsed;

  return (
    <section
      aria-label="Rendimiento y control de tiempo del bloque MIR"
      className="bg-white border border-indigo-100 rounded-2xl p-4 shadow-xs space-y-3.5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <span>
                {isBlockCompleted
                  ? 'Tiempo Final'
                  : 'Cronómetro Global'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Meta: {formatTimerDisplay(recommendedTotalSeconds)}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono tabular-nums text-indigo-950">
                {formatTimerDisplay(secondsElapsed)}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                ({avgSecondsPerCompleted}s / preg)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isBlockCompleted && (
            <button
              type="button"
              onClick={onToggleTimer}
              className="px-2.5 py-1.5 text-xs font-bold rounded-xl border border-sky-200 bg-sky-100/80 hover:bg-sky-200/70 text-sky-950 transition-colors flex items-center gap-1 cursor-pointer"
            >
              {isTimerRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pausar
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Reanudar
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onResetStats}
            className="px-2.5 py-1.5 text-xs font-bold rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar
          </button>
        </div>
      </div>

      {/* Tarjetas pastel de Aciertos, Fallos, Blancos y Netas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-900">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Aciertos (+1)</span>
          </div>
          <p className="text-base font-bold font-mono tabular-nums text-emerald-950 mt-0.5">
            {correctCount}
          </p>
        </div>

        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-900">
            <XCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
            <span>Fallos (-0,33)</span>
          </div>
          <p className="text-base font-bold font-mono tabular-nums text-rose-950 mt-0.5">
            {wrongCount}
          </p>
        </div>

        <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-900">
            <MinusCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>Blancos (0)</span>
          </div>
          <p className="text-base font-bold font-mono tabular-nums text-amber-950 mt-0.5">
            {blankCount}
          </p>
        </div>

        <div className="px-3 py-2 rounded-xl bg-indigo-100/70 border border-indigo-200">
          <div className="flex items-center gap-1 text-[11px] font-bold text-indigo-950">
            <Award className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
            <span>Netas MIR</span>
          </div>
          <p className="text-base font-bold font-mono tabular-nums text-indigo-950 mt-0.5">
            {formattedNetScore}
            <span className="text-xs font-normal text-indigo-700 ml-1">
              / {totalQuestions}
            </span>
          </p>
        </div>
      </div>

      {/* Barra de progreso pastel */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Progreso:{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {completedCount}/{totalQuestions}
            </strong>
          </span>
          <span className="font-mono tabular-nums font-bold text-indigo-950">
            {progressPercent}%
          </span>
        </div>
        <div className="w-full h-2.5 bg-indigo-50 rounded-full overflow-hidden flex border border-indigo-100">
          {totalQuestions > 0 &&
            questions.map((q, idx) => {
              const st = userStates[idx];
              let segmentColor = 'bg-indigo-100/60';
              if (st?.isRevealed) {
                if (st.isSkipped || !st.selectedOption) {
                  segmentColor = 'bg-amber-300';
                } else if (st.selectedOption === q.correctAnswerKey) {
                  segmentColor = 'bg-emerald-300';
                } else {
                  segmentColor = 'bg-rose-300';
                }
              }
              return (
                <div
                  key={idx}
                  className={`h-full flex-1 border-r border-white last:border-r-0 transition-colors duration-200 ${segmentColor}`}
                />
              );
            })}
        </div>
      </div>
    </section>
  );
};

export default SimulationStatsBar;
