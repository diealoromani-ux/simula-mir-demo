import React, { useState, useMemo } from 'react';
import { FavoriteQuestionEntry, QuestionData } from '../types';
import {
  Heart,
  Trash2,
  Play,
  CheckCircle2,
  Lightbulb,
  Compass,
  ChevronDown,
  ChevronUp,
  Sparkles,
  BookOpen,
  Layers,
} from 'lucide-react';

interface FavoritesViewProps {
  favorites: FavoriteQuestionEntry[];
  onRemoveFavorite: (id: string) => void;
  onClearAllFavorites: () => void;
  onPracticeQuestionsInPizarra: (
    questions: QuestionData[],
    startIndex?: number
  ) => void;
  onOpenFlashcards?: () => void;
}

const formatSavedDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  onRemoveFavorite,
  onClearAllFavorites,
  onPracticeQuestionsInPizarra,
  onOpenFlashcards,
}) => {
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(
    favorites[0]?.id || null
  );

  const specialties = useMemo(() => {
    const s = new Set<string>();
    favorites.forEach((f) => s.add(f.specialty));
    return Array.from(s);
  }, [favorites]);

  const filteredFavorites = useMemo(() => {
    if (selectedSpecialty === 'ALL') return favorites;
    return favorites.filter((f) => f.specialty === selectedSpecialty);
  }, [favorites, selectedSpecialty]);

  const handlePracticeAllFiltered = () => {
    if (filteredFavorites.length === 0) return;
    onPracticeQuestionsInPizarra(
      filteredFavorites.map((f) => f.questionData),
      0
    );
  };

  return (
    <div className="max-w-xl mx-auto space-y-3">
      {/* Cabecera de Favoritos */}
      <div className="bg-white/95 rounded-2xl border border-pink-100 shadow-2xs p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest font-bold text-pink-600 bg-pink-50 px-2.5 py-0.5 rounded-md border border-pink-100">
              <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
              Banco Personal MIR
            </span>
            <h1 className="text-base sm:text-lg font-bold text-slate-800 mt-1 font-elegant">
              Preguntas Favoritas ({favorites.length})
            </h1>
          </div>

          <div className="flex items-center gap-1.5 font-ui">
            {favorites.length > 0 && onOpenFlashcards && (
              <button
                type="button"
                onClick={onOpenFlashcards}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-100 hover:bg-violet-200 text-violet-950 border border-violet-200 transition-colors cursor-pointer shadow-2xs"
              >
                <Layers className="w-3.5 h-3.5 text-violet-700" />
                Flashcards SRS
              </button>
            )}
            {filteredFavorites.length > 0 && (
              <button
                type="button"
                onClick={handlePracticeAllFiltered}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-pink-200/90 hover:bg-pink-300/90 text-pink-950 border border-pink-300 transition-colors cursor-pointer shadow-2xs"
              >
                <Play className="w-3.5 h-3.5 fill-pink-900" />
                Pizarra ({filteredFavorites.length})
              </button>
            )}
            {favorites.length > 0 && (
              <button
                type="button"
                onClick={onClearAllFavorites}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-100 transition-colors cursor-pointer"
                title="Vaciar favoritos"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filtro por especialidad */}
        {specialties.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-pink-50 font-ui">
            <button
              type="button"
              onClick={() => setSelectedSpecialty('ALL')}
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                selectedSpecialty === 'ALL'
                  ? 'bg-pink-200/80 text-pink-950 border-pink-300'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Todas ({favorites.length})
            </button>
            {specialties.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialty(spec)}
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  selectedSpecialty === spec
                    ? 'bg-violet-200/80 text-violet-950 border-violet-300'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lista de preguntas marcadas como Favoritas */}
      {filteredFavorites.length === 0 ? (
        <div className="bg-white/95 rounded-2xl border border-pink-100 p-8 text-center space-y-2">
          <Sparkles className="w-7 h-7 text-pink-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 font-elegant">
            Aún no tienes preguntas favoritas guardadas
          </p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto font-elegant">
            Toca el botón con el corazón <strong>Guardar</strong> en la esquina superior derecha de cualquier caso en la Pizarra para guardarlo aquí y repasarlo cuando quieras.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredFavorites.map((fav, idx) => {
            const q = fav.questionData;
            const isExpanded = expandedId === fav.id;
            const correctOpt = q.options.find(
              (o) => o.key === q.correctAnswerKey
            );

            return (
              <div
                key={fav.id}
                className="bg-white/95 rounded-2xl border border-pink-100 shadow-2xs overflow-hidden transition-all hover:border-pink-200"
              >
                {/* Cabecera de la tarjeta favorita */}
                <div className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2 font-ui">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-[#ede9fe] text-violet-900 border border-violet-200 text-[10px] font-bold">
                        {fav.specialty}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-semibold">
                        {q.surgicalAnalysis?.questionType || 'Caso MIR'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {formatSavedDate(fav.savedAtISO)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onPracticeQuestionsInPizarra(
                            filteredFavorites.map((item) => item.questionData),
                            idx
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-pink-100 hover:bg-pink-200 text-pink-950 border border-pink-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Abrir este caso en la Pizarra interactiva"
                      >
                        <Play className="w-3 h-3 fill-pink-800" />
                        Pizarra
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFavorite(fav.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Quitar de favoritos"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Pregunta principal */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : fav.id)
                    }
                    className="w-full text-left space-y-1.5 cursor-pointer group"
                  >
                    <p className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug font-elegant group-hover:text-pink-900 transition-colors">
                      {q.question}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-pink-700 font-ui font-semibold pt-0.5">
                      <span>
                        {isExpanded
                          ? 'Ocultar caso clínico y disección'
                          : 'Ver caso clínico, respuesta y Perla MIR'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </button>
                </div>

                {/* Desplegable con el Caso Clínico, Respuesta Correcta y Perla MIR */}
                {isExpanded && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-pink-50 bg-[#fdf8fb] space-y-2.5 font-elegant text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-pink-100 leading-relaxed text-slate-700">
                      <div className="text-[10px] font-bold uppercase text-slate-400 font-ui mb-1 flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        <span>Caso Clínico</span>
                      </div>
                      {q.vignette}
                    </div>

                    {correctOpt && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-emerald-900 font-ui">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Respuesta Correcta ({correctOpt.key})</span>
                        </div>
                        <p className="font-bold text-emerald-950">
                          {correctOpt.text}
                        </p>
                      </div>
                    )}

                    {q.surgicalAnalysis && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-xl bg-sky-50/90 border border-sky-200 space-y-1">
                          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-sky-900 font-ui">
                            <Compass className="w-3 h-3 text-sky-700" />
                            <span>Enfoque Quirúrgico</span>
                          </div>
                          <p className="text-slate-800 leading-relaxed">
                            {q.surgicalAnalysis.howToApproach}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 space-y-1">
                          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-900 font-ui">
                            <Lightbulb className="w-3 h-3 text-amber-700" />
                            <span>Perla MIR</span>
                          </div>
                          <p className="text-amber-950 leading-relaxed">
                            {q.surgicalAnalysis.mirPearl}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FavoritesView;
