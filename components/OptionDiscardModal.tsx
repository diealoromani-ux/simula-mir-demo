import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  BookmarkPlus,
  Loader2,
  HelpCircle,
  Clock,
  Compass,
} from 'lucide-react';
import { OptionDiscardAnalysis } from '../types';
import { explainOptionDiscard } from '../services/geminiService';

interface OptionDiscardModalProps {
  isOpen: boolean;
  onClose: () => void;
  vignette: string;
  leadIn: string;
  optionKey: string;
  optionText: string;
  correctKey: string;
  correctText: string;
  specialty?: string;
  onSaveToFavorites?: () => void;
}

export const OptionDiscardModal: React.FC<OptionDiscardModalProps> = ({
  isOpen,
  onClose,
  vignette,
  leadIn,
  optionKey,
  optionText,
  correctKey,
  correctText,
  specialty,
  onSaveToFavorites,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [analysis, setAnalysis] = useState<OptionDiscardAnalysis | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setAnalysis(null);
      return;
    }

    let isCancelled = false;
    setLoading(true);

    explainOptionDiscard({
      vignette,
      leadIn,
      optionKey,
      optionText,
      correctKey,
      correctText,
      specialty,
    })
      .then((res) => {
        if (!isCancelled) {
          setAnalysis(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, optionKey, vignette, leadIn, correctKey, correctText, specialty]);

  if (!isOpen) return null;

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
          className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border-2 border-rose-200 overflow-hidden flex flex-col max-h-[88vh]"
        >
          {/* Header pastel */}
          <div className="bg-rose-100/90 px-4 py-3 border-b border-rose-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-950 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/90 border border-rose-300 flex items-center justify-center shadow-2xs shrink-0 text-rose-700">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-xs sm:text-sm tracking-tight truncate">
                  ¿Por qué la opción [{optionKey}] es FALSA?
                </h3>
                <p className="text-[10px] text-rose-800/80 font-medium truncate">
                  Disección quirúrgica a demanda (0 tokens desperdiciados)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-rose-200/80 text-rose-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cuerpo */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
            {/* Opción bajo lupa */}
            <div className="p-3 rounded-2xl bg-rose-50/80 border border-rose-200 text-xs">
              <span className="font-mono font-bold text-rose-700 uppercase tracking-wide mr-1.5">
                Opción [{optionKey}]:
              </span>
              <span className="text-slate-800 font-medium">{optionText}</span>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-7 h-7 text-rose-500 animate-spin" />
                <p className="text-xs font-semibold">
                  Analizando distractor con criterio MIR...
                </p>
              </div>
            ) : analysis ? (
              <div className="space-y-3 font-elegant">
                {/* 1. Razón del descarte */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-900 font-ui font-bold text-[11px] uppercase tracking-wide">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>Razón de descarte en este caso</span>
                  </div>
                  <p className="text-slate-800 text-xs sm:text-[13px] leading-relaxed">
                    {analysis.discardReason}
                  </p>
                </div>

                {/* 2. ¿Cuándo hubiera sido la correcta? (Perla de estudio comparativo) */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-950 font-ui font-bold text-[11px] uppercase tracking-wide">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>¿Cuándo hubiera sido la respuesta correcta?</span>
                  </div>
                  <p className="text-slate-800 text-xs sm:text-[13px] leading-relaxed">
                    {analysis.whenWouldItBeCorrect}
                  </p>
                </div>

                {/* 3. Trampa del tribunal */}
                <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-950 font-ui font-bold text-[11px] uppercase tracking-wide">
                    <Compass className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Trampa típica del tribunal</span>
                  </div>
                  <p className="text-slate-800 text-xs sm:text-[13px] leading-relaxed">
                    {analysis.clinicalTrap}
                  </p>
                </div>

                {/* 4. Pivote clave */}
                <div className="p-2.5 rounded-xl bg-purple-50/80 border border-purple-200 text-purple-950 text-xs flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                  <span className="leading-snug">
                    <strong>Pivote en la viñeta: </strong>
                    {analysis.keyPivot}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 py-6 text-center">
                No se pudo cargar la autopsia de la opción.
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
            {onSaveToFavorites ? (
              <button
                type="button"
                onClick={() => {
                  onSaveToFavorites();
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="px-3 py-1.5 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-pink-700" />
                <span>{copied ? '¡Guardada en Favoritos!' : 'Guardar Caso en Favoritos'}</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-500 font-medium">
                Técnica MIR Quirúrgica
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-rose-200 hover:bg-rose-300 text-rose-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
