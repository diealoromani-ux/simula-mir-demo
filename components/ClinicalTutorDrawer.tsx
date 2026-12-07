import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Send,
  Loader2,
  GraduationCap,
  CheckCircle2,
  Lightbulb,
  HelpCircle,
  MessageSquare,
  Trash2,
  Layers,
  Clock,
  Check,
} from 'lucide-react';
import { ClinicalTutorResponse, TutorConsultationEntry } from '../types';
import { askClinicalTutor } from '../services/geminiService';

export const TUTOR_SESSION_STORAGE_KEY = 'simula_mir_tutor_session_history_v1';

export const loadSavedTutorConsultations = (): TutorConsultationEntry[] => {
  try {
    const raw = localStorage.getItem(TUTOR_SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveTutorConsultations = (entries: TutorConsultationEntry[]) => {
  try {
    localStorage.setItem(TUTOR_SESSION_STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new CustomEvent('simula_mir_tutor_updated'));
  } catch {
    // Ignore storage quota errors
  }
};

interface ClinicalTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  vignette: string;
  leadIn: string;
  correctAnswerKey: string;
  explanation: string;
  questionNumber?: number;
  onNavigateToQuestion?: (questionIndex: number) => void;
}

const QUICK_DOUBTS = [
  '¿Cuál es el hallazgo o pivote rector de esta viñeta?',
  '¿Cómo interpreto las constantes y datos de la analítica?',
  '¿Qué diagnóstico sindrómico orienta este cuadro clínico?',
  '¿Cuál es el escalón de tratamiento o prueba de primera línea?',
  '¿Qué dato de la viñeta descarta los distractores más tentadores?',
];

export const ClinicalTutorDrawer: React.FC<ClinicalTutorDrawerProps> = ({
  isOpen,
  onClose,
  vignette,
  leadIn,
  correctAnswerKey,
  explanation,
  questionNumber = 1,
  onNavigateToQuestion,
}) => {
  const [userDoubt, setUserDoubt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [filterScope, setFilterScope] = useState<'current' | 'all'>('current');
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);

  // Historial completo guardado en almacenamiento local para la sesión
  const [consultations, setConsultations] = useState<TutorConsultationEntry[]>(
    () => loadSavedTutorConsultations()
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Sincronizar con almacenamiento local al abrir o cambiar de caso
  useEffect(() => {
    if (isOpen) {
      setConsultations(loadSavedTutorConsultations());
      setShowClearConfirm(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, questionNumber]);

  // Escuchar tecla Escape para cerrar
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Consultas específicas para el caso activo
  const currentCaseConsultations = useMemo(() => {
    return consultations.filter(
      (entry) =>
        entry.questionNumber === questionNumber ||
        (entry.questionLeadIn && entry.questionLeadIn === leadIn)
    );
  }, [consultations, questionNumber, leadIn]);

  // Consultas que se mostrarán según la pestaña activa
  const displayedConsultations =
    filterScope === 'current' ? currentCaseConsultations : consultations;

  const handleAskTutor = async (customQuestion?: string) => {
    const questionToAsk = (customQuestion || userDoubt).trim();
    if (!questionToAsk || loading) return;

    setUserDoubt('');
    setLoading(true);

    try {
      const res = await askClinicalTutor({
        vignette,
        leadIn,
        correctAnswerKey,
        explanation,
        userDoubt: questionToAsk,
      });

      const newEntry: TutorConsultationEntry = {
        id: `tutor-qa-${Date.now()}`,
        questionNumber: questionNumber,
        questionLeadIn: leadIn,
        doubt: questionToAsk,
        response: res,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        dateISO: new Date().toISOString(),
      };

      const updated = [newEntry, ...consultations];
      setConsultations(updated);
      saveTutorConsultations(updated);

      // Si estábamos en "todo el bloque", asegurar que se visualice
      setTimeout(() => {
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
    } catch {
      // Manejado con fallback en el servicio
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSingleEntry = (id: string) => {
    const next = consultations.filter((item) => item.id !== id);
    setConsultations(next);
    saveTutorConsultations(next);
  };

  const handleClearAllHistory = () => {
    setConsultations([]);
    saveTutorConsultations([]);
    setShowClearConfirm(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center font-ui"
          onClick={onClose}
        >
          {/* Backdrop con desenfoque suave */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
          />

          {/* Panel Deslizante Inferior (Bottom Sheet) */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-white rounded-t-3xl shadow-2xl border-t-2 border-sky-300 max-h-[86vh] sm:max-h-[82vh] flex flex-col overflow-hidden z-10"
          >
            {/* Tirador táctil superior para móvil */}
            <div className="pt-2 pb-1 flex justify-center bg-sky-50/80 cursor-grab active:cursor-grabbing">
              <span className="w-10 h-1.5 rounded-full bg-sky-300/80 block" />
            </div>

            {/* Cabecera del Panel */}
            <div className="bg-sky-50/80 px-4 py-2.5 border-b border-sky-200/90 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-sky-200/90 border border-sky-300 flex items-center justify-center shrink-0 text-sky-800 shadow-2xs">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-bold text-xs sm:text-sm text-sky-950 font-elegant truncate">
                      Tutor IA Clínico
                    </h3>
                    <span className="px-1.5 py-0.5 rounded-md bg-white border border-sky-200 text-[10px] font-mono font-bold text-sky-800">
                      Caso #{questionNumber}
                    </span>
                    <span className="px-1.5 py-0.2 rounded-md bg-sky-200/80 text-sky-900 text-[9px] font-bold font-mono">
                      Guardado local activo
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-sky-800/80 truncate">
                    Historial persistente para revisar dudas de todo el bloque
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {consultations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm((prev) => !prev)}
                    title="Borrar historial de consultas del Tutor"
                    className="p-1.5 rounded-xl hover:bg-rose-100 text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  title="Cerrar panel Tutor IA"
                  className="p-1.5 rounded-xl hover:bg-sky-200/80 text-sky-900 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Alerta de confirmación para borrar historial */}
            {showClearConfirm && (
              <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-950">
                <span>¿Deseas vaciar todas las consultas guardadas de la sesión?</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearAllHistory}
                    className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] cursor-pointer"
                  >
                    Sí, vaciar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(false)}
                    className="px-2 py-0.5 rounded-lg bg-white border border-rose-200 text-slate-700 font-medium text-[10px] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Selector de ámbito: Consultas de este caso vs Consultas de todo el bloque */}
            <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-slate-200 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilterScope('current')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    filterScope === 'current'
                      ? 'bg-sky-100 text-sky-950 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Este caso (#{questionNumber})</span>
                  {currentCaseConsultations.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-sky-200 text-sky-900 text-[10px] flex items-center justify-center font-mono font-bold">
                      {currentCaseConsultations.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setFilterScope('all')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    filterScope === 'all'
                      ? 'bg-sky-100 text-sky-950 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3 h-3 text-sky-700" />
                  <span>Todo el bloque</span>
                  {consultations.length > 0 && (
                    <span className="w-4 h-4 rounded-full bg-sky-200 text-sky-900 text-[10px] flex items-center justify-center font-mono font-bold">
                      {consultations.length}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-[200px] hidden sm:flex">
                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">Pregunta: {leadIn}</span>
              </div>
            </div>

            {/* Contenedor central con scroll */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 font-elegant"
            >
              {/* Sugerencias de dudas frecuentes para un solo tap (solo en modo este caso) */}
              {filterScope === 'current' && (
                <div className="space-y-1.5 font-ui">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-sky-600" />
                    Dudas frecuentes con 1 toque para el Caso #{questionNumber}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_DOUBTS.map((doubt) => (
                      <button
                        key={doubt}
                        type="button"
                        onClick={() => handleAskTutor(doubt)}
                        disabled={loading}
                        className="px-2.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[11px] font-medium text-sky-950 transition-colors text-left cursor-pointer disabled:opacity-50"
                      >
                        💡 {doubt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Estado de carga */}
              {loading && (
                <div className="py-6 flex flex-col items-center justify-center gap-2 text-slate-500 font-ui">
                  <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
                  <p className="text-xs font-semibold text-sky-900">
                    El Tutor IA está analizando los datos clínicos del caso...
                  </p>
                </div>
              )}

              {/* Feed de respuestas del Tutor */}
              {displayedConsultations.length > 0 ? (
                <div className="space-y-3.5">
                  {displayedConsultations.map((item) => {
                    const isFromCurrentCase =
                      item.questionNumber === questionNumber;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border p-3.5 space-y-3 shadow-2xs transition-all ${
                          isFromCurrentCase
                            ? 'border-sky-200 bg-sky-50/40'
                            : 'border-slate-200 bg-slate-50/70'
                        }`}
                      >
                        {/* Cabecera del ítem de consulta */}
                        <div className="flex items-center justify-between gap-2 font-ui">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono ${
                                isFromCurrentCase
                                  ? 'bg-sky-200 text-sky-950 border border-sky-300'
                                  : 'bg-slate-200 text-slate-800 border border-slate-300'
                              }`}
                            >
                              Caso #{item.questionNumber}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {item.timestamp}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {!isFromCurrentCase && onNavigateToQuestion && (
                              <button
                                type="button"
                                onClick={() => {
                                  onNavigateToQuestion(item.questionNumber - 1);
                                  onClose();
                                }}
                                className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                Ir a este caso →
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteSingleEntry(item.id)}
                              title="Eliminar esta consulta"
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Duda formulada por el opositor */}
                        <div className="flex items-start gap-2 text-xs">
                          <MessageSquare className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <span className="font-bold text-sky-950 font-ui">
                              Tu consulta:{' '}
                            </span>
                            <span className="text-slate-800 font-medium">
                              "{item.doubt}"
                            </span>
                          </div>
                        </div>

                        {/* 1. Respuesta concisa del Tutor */}
                        <div className="p-3 rounded-xl bg-white border border-sky-200/90 space-y-1">
                          <div className="flex items-center gap-1.5 text-sky-900 font-ui font-bold text-[11px] uppercase tracking-wide">
                            <Sparkles className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                            <span>Respuesta del Tutor Clínico</span>
                          </div>
                          <p className="text-slate-900 text-xs sm:text-[13px] leading-relaxed">
                            {item.response.tutorSummary}
                          </p>
                        </div>

                        {/* 2. Razonamiento clínico y fisiopatológico */}
                        <div className="p-3 rounded-xl bg-white/80 border border-slate-200 space-y-1">
                          <div className="text-[10px] font-ui font-bold text-slate-700 uppercase tracking-wide">
                            Fisiopatología y Criterio MIR
                          </div>
                          <p className="text-slate-800 text-xs sm:text-[12.5px] leading-relaxed">
                            {item.response.coreRationale}
                          </p>
                        </div>

                        {/* 3. Puntos clave para el examen */}
                        {item.response.keyCheckpoints &&
                          item.response.keyCheckpoints.length > 0 && (
                            <div className="p-3 rounded-xl bg-emerald-50/90 border border-emerald-200 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-emerald-950 font-ui font-bold text-[10.5px] uppercase tracking-wide">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>Puntos clave a recordar</span>
                              </div>
                              <ul className="space-y-1">
                                {item.response.keyCheckpoints.map((pt, i) => (
                                  <li
                                    key={i}
                                    className="text-xs text-slate-800 flex items-start gap-1.5"
                                  >
                                    <span className="font-bold font-mono text-emerald-700 shrink-0">
                                      {i + 1}.
                                    </span>
                                    <span>{pt}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                        {/* 4. Consejo táctico de técnica MIR */}
                        {item.response.clinicalRecommendation && (
                          <div className="p-2.5 rounded-xl bg-purple-50/80 border border-purple-200 text-purple-950 text-xs flex items-start gap-2">
                            <Lightbulb className="w-3.5 h-3.5 text-purple-700 shrink-0 mt-0.5" />
                            <p className="leading-snug">
                              <strong>Consejo de examen: </strong>
                              {item.response.clinicalRecommendation}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                !loading && (
                  <div className="py-8 text-center text-slate-500 space-y-2">
                    <GraduationCap className="w-8 h-8 text-sky-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700">
                      {filterScope === 'current'
                        ? `Aún no has consultado al Tutor sobre el Caso #${questionNumber}`
                        : 'No hay consultas registradas en este bloque'}
                    </p>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                      Puedes preguntar cualquier duda médica. Las respuestas se guardan automáticamente en tu dispositivo para que puedas revisarlas mientras avanzas.
                    </p>
                  </div>
                )
              )}
            </div>

            {/* Barra inferior fija de entrada de texto */}
            <div className="p-3 bg-white border-t border-slate-200/90 shrink-0 space-y-1.5 font-ui">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskTutor();
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={userDoubt}
                  onChange={(e) => setUserDoubt(e.target.value)}
                  placeholder={`Pregunta sobre el Caso #${questionNumber}... (ej. ¿Por qué la TA baja orienta a sepsis biliar?)`}
                  disabled={loading}
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-400 bg-slate-50/70 font-elegant text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="submit"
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
              </form>

              <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                <span>Presiona Enter para enviar</span>
                <span>Guardado automático local</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ClinicalTutorDrawer;
