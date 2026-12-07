import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Send,
  Loader2,
  GraduationCap,
  CheckCircle2,
  Lightbulb,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import { ClinicalTutorResponse } from '../types';
import { askClinicalTutor } from '../services/geminiService';

interface ClinicalTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  vignette: string;
  leadIn: string;
  correctAnswerKey: string;
  explanation: string;
}

const QUICK_DOUBTS = [
  '¿Por qué la correcta es la mejor opción frente a las demás?',
  '¿Qué dato de la viñeta descarta los distractores más tentadores?',
  '¿Cómo enfocaría este caso en el examen bajo presión de tiempo?',
  'Explícame la fisiopatología clave en 2 pasos sencillos.',
];

export const ClinicalTutorModal: React.FC<ClinicalTutorModalProps> = ({
  isOpen,
  onClose,
  vignette,
  leadIn,
  correctAnswerKey,
  explanation,
}) => {
  const [userDoubt, setUserDoubt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [tutorResult, setTutorResult] = useState<ClinicalTutorResponse | null>(null);

  const handleAskTutor = async (customQuestion?: string) => {
    const questionToAsk = (customQuestion || userDoubt).trim();
    if (!questionToAsk) return;

    setUserDoubt(questionToAsk);
    setLoading(true);

    try {
      const res = await askClinicalTutor({
        vignette,
        leadIn,
        correctAnswerKey,
        explanation,
        userDoubt: questionToAsk,
      });
      setTutorResult(res);
    } catch {
      // Ignored
    } finally {
      setLoading(false);
    }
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
          className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border-2 border-sky-200 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="bg-sky-100/90 px-4 py-3 border-b border-sky-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-950 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/95 border border-sky-300 flex items-center justify-center shadow-2xs shrink-0 text-sky-700">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-xs sm:text-sm tracking-tight truncate">
                  Tutor Clínico IA · Dudas Concretas
                </h3>
                <p className="text-[10px] text-sky-800/80 font-medium truncate">
                  Ahorro inteligente de tokens: solo consultas lo que necesitas
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-sky-200/80 text-sky-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Formulario y Respuestas */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
            {/* Preguntas rápidas en chips */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <HelpCircle className="w-3 h-3 text-sky-600" />
                <span>¿Qué duda quieres resolver de este caso?</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_DOUBTS.map((doubt) => (
                  <button
                    key={doubt}
                    type="button"
                    onClick={() => handleAskTutor(doubt)}
                    className="px-2.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[11px] font-medium text-sky-950 transition-colors text-left cursor-pointer"
                  >
                    💡 {doubt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input personalizado */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={userDoubt}
                onChange={(e) => setUserDoubt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAskTutor();
                  }
                }}
                placeholder="O escribe aquí tu duda médica puntual sobre esta pregunta..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-400 bg-slate-50/60 font-elegant"
              />
              <button
                type="button"
                onClick={() => handleAskTutor()}
                disabled={loading || !userDoubt.trim()}
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Preguntar</span>
              </button>
            </div>

            {/* Loading */}
            {loading && (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
                <p className="text-xs font-semibold">
                  El Tutor MIR está elaborando la explicación clínica...
                </p>
              </div>
            )}

            {/* Resultado del Tutor */}
            {!loading && tutorResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3 font-elegant"
              >
                {/* 1. Resumen directo */}
                <div className="p-3.5 rounded-2xl bg-sky-50/90 border border-sky-200/90 space-y-1">
                  <div className="flex items-center gap-1.5 text-sky-950 font-ui font-bold text-[11px] uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                    <span>Respuesta del Tutor Clínico</span>
                  </div>
                  <p className="text-slate-900 text-xs sm:text-[13px] leading-relaxed">
                    {tutorResult.tutorSummary}
                  </p>
                </div>

                {/* 2. Razonamiento clave */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="text-[11px] font-ui font-bold text-slate-800 uppercase tracking-wide">
                    Razonamiento Fisiopatológico y Guías
                  </div>
                  <p className="text-slate-800 text-xs sm:text-[13px] leading-relaxed">
                    {tutorResult.coreRationale}
                  </p>
                </div>

                {/* 3. Puntos clave a recordar el día del MIR */}
                {tutorResult.keyCheckpoints && tutorResult.keyCheckpoints.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-1.5 text-emerald-950 font-ui font-bold text-[11px] uppercase tracking-wide">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>3 Puntos Clave para el Examen MIR</span>
                    </div>
                    <ul className="space-y-1">
                      {tutorResult.keyCheckpoints.map((point, i) => (
                        <li key={i} className="text-xs text-slate-800 flex items-start gap-2">
                          <span className="font-bold font-mono text-emerald-700 shrink-0">
                            {i + 1}.
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 4. Recomendación táctica */}
                <div className="p-3 rounded-xl bg-purple-50/80 border border-purple-200 text-purple-950 text-xs flex items-start gap-2">
                  <Lightbulb className="w-3.5 h-3.5 text-purple-700 shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    <strong>Consejo de examen: </strong>
                    {tutorResult.clinicalRecommendation}
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 font-medium">
              Respaldado por guías clínicas y técnica de examen MIR
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-sky-200 hover:bg-sky-300 text-sky-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Listo
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
