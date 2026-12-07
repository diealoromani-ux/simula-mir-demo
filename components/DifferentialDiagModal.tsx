import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Scale,
  Sparkles,
  Loader2,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { QuestionOption, DiffDiagResponse } from '../types';
import { compareDifferentialDiagnosis } from '../services/geminiService';

interface DifferentialDiagModalProps {
  isOpen: boolean;
  onClose: () => void;
  vignette: string;
  options: QuestionOption[];
  correctAnswerKey: string;
}

export const DifferentialDiagModal: React.FC<DifferentialDiagModalProps> = ({
  isOpen,
  onClose,
  vignette,
  options,
  correctAnswerKey,
}) => {
  const [optionAKey, setOptionAKey] = useState<string>('A');
  const [optionBKey, setOptionBKey] = useState<string>('B');
  const [loading, setLoading] = useState<boolean>(false);
  const [diffResult, setDiffResult] = useState<DiffDiagResponse | null>(null);

  // Seleccionar opciones iniciales lógicas (la correcta + el distractor más común)
  useEffect(() => {
    if (!isOpen) return;
    const correctIdx = options.findIndex((o) => o.key === correctAnswerKey);
    const primaryKey = correctIdx >= 0 ? options[correctIdx].key : options[0]?.key || 'A';
    const altOption = options.find((o) => o.key !== primaryKey);
    const secondaryKey = altOption?.key || (primaryKey === 'A' ? 'B' : 'A');

    setOptionAKey(primaryKey);
    setOptionBKey(secondaryKey);
  }, [isOpen, options, correctAnswerKey]);

  const handleRunComparison = async (keyA: string, keyB: string) => {
    const optA = options.find((o) => o.key === keyA);
    const optB = options.find((o) => o.key === keyB);
    if (!optA || !optB) return;

    setLoading(true);
    try {
      const res = await compareDifferentialDiagnosis({
        vignette,
        optionA: { key: optA.key, text: optA.text },
        optionB: { key: optB.key, text: optB.text },
      });
      setDiffResult(res);
    } catch {
      // Handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && optionAKey && optionBKey && optionAKey !== optionBKey) {
      handleRunComparison(optionAKey, optionBKey);
    }
  }, [isOpen, optionAKey, optionBKey]);

  if (!isOpen) return null;

  const optAObj = options.find((o) => o.key === optionAKey);
  const optBObj = options.find((o) => o.key === optionBKey);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs font-ui"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border-2 border-violet-200 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="bg-violet-100/90 px-4 py-3 border-b border-violet-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-violet-950 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/95 border border-violet-300 flex items-center justify-center shadow-2xs shrink-0 text-violet-700">
                <Scale className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-xs sm:text-sm tracking-tight truncate">
                  Comparador Diferencial IA
                </h3>
                <p className="text-[10px] text-violet-800/80 font-medium truncate">
                  Duelo de opciones dudosas: distingue cuándo elegir una u otra
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-violet-200/80 text-violet-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Selectores de opciones a comparar */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
            <div className="p-3 rounded-2xl bg-violet-50/80 border border-violet-200 space-y-2">
              <span className="text-[11px] font-bold text-violet-950 block">
                Selecciona las 2 opciones entre las que dudas:
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                    Opción 1:
                  </label>
                  <select
                    value={optionAKey}
                    onChange={(e) => setOptionAKey(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-violet-300 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                  >
                    {options.map((opt) => (
                      <option key={opt.key} value={opt.key} disabled={opt.key === optionBKey}>
                        [{opt.key}] {opt.text.slice(0, 36)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-600 block mb-1">
                    Opción 2:
                  </label>
                  <select
                    value={optionBKey}
                    onChange={(e) => setOptionBKey(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-violet-300 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
                  >
                    {options.map((opt) => (
                      <option key={opt.key} value={opt.key} disabled={opt.key === optionAKey}>
                        [{opt.key}] {opt.text.slice(0, 36)}...
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-7 h-7 text-violet-600 animate-spin" />
                <p className="text-xs font-semibold">
                  Analizando el diagnóstico diferencial entre ambas opciones...
                </p>
              </div>
            ) : diffResult ? (
              <div className="space-y-3 font-elegant">
                {/* Diferenciador rector */}
                <div className="p-3.5 rounded-2xl bg-violet-100/70 border border-violet-300 space-y-1">
                  <div className="flex items-center gap-1.5 text-violet-950 font-ui font-bold text-[11px] uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                    <span>Diferenciador Pivote Principal</span>
                  </div>
                  <p className="text-slate-900 text-xs sm:text-[13px] font-medium leading-relaxed">
                    {diffResult.differentiatingFeature}
                  </p>
                </div>

                {/* Tabla comparativa paralela */}
                {diffResult.comparisonPoints && diffResult.comparisonPoints.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 overflow-hidden font-ui">
                    <div className="bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-700 grid grid-cols-12 gap-2 border-b border-slate-200">
                      <div className="col-span-4">Criterio MIR</div>
                      <div className="col-span-4 font-mono">[{optionAKey}] {optAObj?.key === correctAnswerKey ? '✓ Correcta' : 'Distractor'}</div>
                      <div className="col-span-4 font-mono">[{optionBKey}] {optBObj?.key === correctAnswerKey ? '✓ Correcta' : 'Distractor'}</div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {diffResult.comparisonPoints.map((item, idx) => (
                        <div key={idx} className="p-2.5 text-xs grid grid-cols-12 gap-2 hover:bg-slate-50 transition-colors">
                          <div className="col-span-4 font-bold text-slate-800 text-[11px]">
                            {item.criterion}
                          </div>
                          <div className="col-span-4 text-slate-700 leading-snug">
                            {item.optionA}
                          </div>
                          <div className="col-span-4 text-slate-700 leading-snug">
                            {item.optionB}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Veredicto en este caso */}
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-950 font-ui font-bold text-[11px] uppercase tracking-wide">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>Veredicto en este caso clínico</span>
                  </div>
                  <p className="text-slate-800 text-xs sm:text-[13px] leading-relaxed">
                    {diffResult.verdictInThisCase}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 font-medium">
              Diferenciación de alta precisión técnica
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-violet-200 hover:bg-violet-300 text-violet-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Listo
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
