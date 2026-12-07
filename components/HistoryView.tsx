import React from 'react';
import { BlockHistoryEntry } from '../types';
import { History, Clock, Trash2, Award, Calendar, CheckCircle2, XCircle, MinusCircle, PlusCircle, Sparkles } from 'lucide-react';

interface HistoryViewProps {
  history: BlockHistoryEntry[];
  onClearHistory: () => void;
  onDeleteEntry: (id: string) => void;
  onSaveCurrentBlock?: () => void;
  canSaveCurrentBlock?: boolean;
}

const formatDuration = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const formatDate = (iso: string) => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onClearHistory,
  onDeleteEntry,
  onSaveCurrentBlock,
  canSaveCurrentBlock,
}) => {
  const totalBlocks = history.length;

  const avgNetPercentage =
    totalBlocks > 0
      ? Math.round(
          (history.reduce(
            (acc, item) =>
              acc + (item.totalQuestions > 0 ? Math.max(0, item.netScore) / item.totalQuestions : 0),
            0
          ) /
            totalBlocks) *
            100
        )
      : 0;

  const avgSecondsPerQuestion =
    totalBlocks > 0
      ? Math.round(
          history.reduce((acc, item) => acc + item.secondsElapsed, 0) /
            Math.max(
              1,
              history.reduce((acc, item) => acc + item.totalQuestions, 0)
            )
        )
      : 0;

  return (
    <div className="max-w-xl mx-auto space-y-3.5">
      {/* Header Card */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 shadow-xs p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest font-semibold text-pink-600 bg-pink-50 px-2.5 py-0.5 rounded-md border border-pink-100">
              <History className="w-3 h-3" />
              Progreso Longitudinal MIR
            </span>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight mt-1 font-elegant">
              Historial de Bloques Completados
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {canSaveCurrentBlock && onSaveCurrentBlock && (
              <button
                type="button"
                onClick={onSaveCurrentBlock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-pink-100 text-pink-800 border border-pink-200 hover:bg-pink-200 transition-colors cursor-pointer shadow-2xs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Guardar bloque actual
              </button>
            )}
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-100 transition-colors cursor-pointer"
                title="Borrar todo el historial"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Summary KPIs in Pastel Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-xl bg-[#fce7f3]/55 border border-pink-200/80 text-center">
            <span className="block font-mono text-lg font-bold text-pink-900">
              {totalBlocks}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-pink-700">
              Bloques
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#d1fae5]/55 border border-emerald-200/80 text-center">
            <span className="block font-mono text-lg font-bold text-emerald-900">
              {avgNetPercentage}%
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              Rendimiento Neto
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#ede9fe]/65 border border-violet-200/80 text-center">
            <span className="block font-mono text-lg font-bold text-violet-900">
              {avgSecondsPerQuestion}s
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
              Tiempo / Preg
            </span>
          </div>
        </div>
      </div>

      {/* Historical Entries List */}
      {history.length === 0 ? (
        <div className="bg-white/90 rounded-2xl border border-pink-100 p-8 text-center space-y-2">
          <Sparkles className="w-7 h-7 text-pink-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 font-elegant">
            Aún no hay bloques guardados en tu historial
          </p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto font-elegant">
            Al responder todas las preguntas de un bloque en la Pizarra, tu resultado neto, especialidad y tiempo se guardarán automáticamente aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {history.map((entry, idx) => {
            const pct =
              entry.totalQuestions > 0
                ? Math.max(0, Math.min(100, Math.round((entry.netScore / entry.totalQuestions) * 100)))
                : 0;

            return (
              <div
                key={entry.id}
                className="bg-white/95 rounded-2xl border border-pink-100/90 shadow-2xs p-3.5 sm:p-4 transition-all hover:border-pink-200"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-[#ede9fe] text-violet-900 border border-violet-200 font-semibold text-xs">
                        {entry.specialty}
                      </span>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 border border-pink-200 text-[10px] font-mono font-semibold">
                          MÁS RECIENTE
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-pink-400" />
                        {formatDate(entry.dateISO)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-violet-700 font-semibold">
                        <Clock className="w-3 h-3 text-violet-500" />
                        {formatDuration(entry.secondsElapsed)}
                      </span>
                    </div>
                  </div>

                  {/* Final Net Score Pill */}
                  <div className="flex items-center gap-2">
                    <div className="text-right px-2.5 py-1 rounded-xl bg-gradient-to-br from-pink-50 to-violet-50 border border-pink-200/80">
                      <div className="flex items-center justify-end gap-1">
                        <Award className="w-3.5 h-3.5 text-pink-600" />
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {entry.netScore.toFixed(2)}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          / {entry.totalQuestions}
                        </span>
                      </div>
                      <span className="block text-[9px] font-mono uppercase tracking-wider text-pink-700 font-semibold">
                        Netas ({pct}%)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Eliminar registro"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress bar and breakdown */}
                <div className="w-full h-1.5 bg-pink-50 rounded-full overflow-hidden border border-pink-100 my-2">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-300 via-pink-300 to-violet-300 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono pt-0.5 text-slate-600">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      {entry.correctCount} Aciertos
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                      <XCircle className="w-3 h-3 text-rose-400" />
                      {entry.wrongCount} Fallos
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <MinusCircle className="w-3 h-3 text-slate-400" />
                      {entry.blankCount} Blancos
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-elegant italic">
                    {Math.round(entry.secondsElapsed / Math.max(1, entry.totalQuestions))}s / preg
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
