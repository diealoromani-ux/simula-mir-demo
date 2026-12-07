import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  BookmarkPlus,
  Loader2,
  Copy,
  Check,
  Brain,
  Zap,
} from 'lucide-react';
import { ClinicalMnemonicResponse } from '../types';
import { generateClinicalMnemonic } from '../services/geminiService';

interface MnemonicModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic: string;
  clinicalConcept: string;
  question: string;
  correctAnswerText: string;
  mirPearl: string;
  onSaveToFavorites?: () => void;
}

export const MnemonicModal: React.FC<MnemonicModalProps> = ({
  isOpen,
  onClose,
  topic,
  clinicalConcept,
  question,
  correctAnswerText,
  mirPearl,
  onSaveToFavorites,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [mnemonic, setMnemonic] = useState<ClinicalMnemonicResponse | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setMnemonic(null);
      return;
    }

    let isCancelled = false;
    setLoading(true);

    generateClinicalMnemonic({
      topic,
      clinicalConcept,
      question,
      correctAnswerText,
      mirPearl,
    })
      .then((res) => {
        if (!isCancelled) {
          setMnemonic(res);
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
  }, [isOpen, topic, clinicalConcept, question, correctAnswerText, mirPearl]);

  const handleCopy = () => {
    if (!mnemonic) return;
    const textToCopy = `${mnemonic.rule}\n\n${mnemonic.mnemonicBreakdown.join('\n')}\n\n${mnemonic.explanation}\n\nGancho: ${mnemonic.retentionHook}`;
    navigator.clipboard?.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
          className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border-2 border-amber-300 overflow-hidden flex flex-col max-h-[88vh]"
        >
          {/* Header pastel */}
          <div className="bg-amber-100/90 px-4 py-3 border-b border-amber-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-950 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/95 border border-amber-300 flex items-center justify-center shadow-2xs shrink-0 text-amber-700">
                <Brain className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-xs sm:text-sm tracking-tight truncate">
                  Mnemotecnia Clínica IA
                </h3>
                <p className="text-[10px] text-amber-800/80 font-medium truncate">
                  Regla de memoria inolvidable para fijar este concepto
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-amber-200/80 text-amber-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cuerpo */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-7 h-7 text-amber-500 animate-spin" />
                <p className="text-xs font-semibold">
                  Diseñando regla mnemotécnica de alto impacto...
                </p>
              </div>
            ) : mnemonic ? (
              <div className="space-y-3 font-elegant">
                {/* Gran tarjeta destacada con la regla */}
                <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-center space-y-2 shadow-2xs">
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-bold font-ui uppercase tracking-wider">
                    <Zap className="w-3 h-3 text-amber-700" />
                    Regla de Oro
                  </div>
                  <h4 className="text-base sm:text-lg font-bold font-ui text-amber-950 tracking-tight">
                    {mnemonic.rule}
                  </h4>
                </div>

                {/* Desglose letra por letra / concepto */}
                {mnemonic.mnemonicBreakdown && mnemonic.mnemonicBreakdown.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="text-[11px] font-ui font-bold text-slate-800 uppercase tracking-wide">
                      Desglose del acrónimo / asociación:
                    </div>
                    <div className="space-y-1.5">
                      {mnemonic.mnemonicBreakdown.map((item, idx) => (
                        <div
                          key={idx}
                          className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 font-mono font-semibold flex items-center gap-2"
                        >
                          <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-900 flex items-center justify-center text-[10px] font-bold">
                            {idx + 1}
                          </span>
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Explicación */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                  <strong className="text-emerald-950 font-ui block mb-1">
                    ¿Por qué funciona esta asociación?
                  </strong>
                  {mnemonic.explanation}
                </div>

                {/* Gancho mental */}
                <div className="p-3 rounded-xl bg-purple-50/80 border border-purple-200 text-purple-950 text-xs flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-ui">Gancho de evocación en examen:</strong>
                    <span>{mnemonic.retentionHook}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 py-6 text-center">
                No se pudo generar la regla mnemotécnica.
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!mnemonic}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiada' : 'Copiar'}</span>
              </button>

              {onSaveToFavorites && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveToFavorites();
                    setSaved(true);
                    setTimeout(() => setSaved(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-pink-700" />
                  <span>{saved ? '¡Guardada en Flashcards!' : 'Guardar en Flashcards'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Listo
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
