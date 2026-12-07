import React, { useState, useEffect } from 'react';
import {
  Zap,
  Sparkles,
  Play,
  BookmarkPlus,
  Trash2,
  Check,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Layers,
  Gauge,
  Hash,
  Loader2,
} from 'lucide-react';
import { Specialty, Difficulty } from '../types';
import { isDemoMode } from '../demoMode';

export interface SmartBlockPreset {
  id: string;
  name: string;
  specialties: Specialty[];
  difficulty: Difficulty;
  questionCount: number;
  pastelTheme: 'violet' | 'sky' | 'emerald' | 'amber' | 'rose' | 'pink';
  isCustom?: boolean;
}

interface SmartBlockPanelProps {
  onStartSmartBlock: (config: {
    specialties: Specialty[];
    difficulty: Difficulty;
    questionCount: number;
    presetName?: string;
    customTopic?: string;
  }) => void;
  isLoading?: boolean;
}

const HIGH_YIELD_WEAK_TOPICS = [
  'Acidosis metabólica y Anion Gap',
  'Endocarditis infecciosa y Criterios Duke',
  'Shock séptico y manejo Surviving Sepsis',
  'Glomerulonefritis y Síndrome Nefrótico/Nefrítico',
  'Código ictus: fibrinolisis vs trombectomía',
  'Trastornos del potasio y del sodio',
];

const SMART_PRESETS_STORAGE_KEY = 'simula_mir_smart_block_presets_v1';
const SMART_LAST_CONFIG_STORAGE_KEY = 'simula_mir_smart_block_last_config_v1';

const SHORT_SPECIALTY_LABELS: Record<Specialty, string> = {
  [Specialty.INTERNAL_MEDICINE]: 'Med. Interna / Infecciosas',
  [Specialty.CARDIOLOGY]: 'Cardio y Neumología',
  [Specialty.DIGESTIVE_SURGERY]: 'Digestivo y Cirugía',
  [Specialty.PEDIATRICS]: 'Pediatría',
  [Specialty.GYNECOLOGY]: 'Ginecología y Obst.',
  [Specialty.NEUROLOGY]: 'Neurología y Neurocir.',
  [Specialty.PSYCHIATRY]: 'Psiquiatría',
  [Specialty.FAMILY_MEDICINE]: 'Urgencias y Familia',
};

const SHORT_DIFFICULTY_LABELS: Record<
  Difficulty,
  { short: string; badge: string }
> = {
  [Difficulty.TRAINING]: {
    short: 'Estándar MIR',
    badge: 'Frecuentes',
  },
  [Difficulty.ADVANCED]: {
    short: 'Complejos / Atípicos',
    badge: 'Alta exigencia',
  },
  [Difficulty.RANDOM]: {
    short: 'Mixto Calibrado',
    badge: 'Equilibrado',
  },
};

const DEFAULT_SMART_PRESETS: SmartBlockPreset[] = [
  {
    id: 'preset-guardia-express',
    name: 'Guardia Express',
    specialties: [
      Specialty.FAMILY_MEDICINE,
      Specialty.CARDIOLOGY,
      Specialty.INTERNAL_MEDICINE,
    ],
    difficulty: Difficulty.RANDOM,
    questionCount: 4,
    pastelTheme: 'sky',
  },
  {
    id: 'preset-troncales-mir',
    name: 'Troncales de Alto Peso',
    specialties: [
      Specialty.DIGESTIVE_SURGERY,
      Specialty.CARDIOLOGY,
      Specialty.INTERNAL_MEDICINE,
    ],
    difficulty: Difficulty.TRAINING,
    questionCount: 6,
    pastelTheme: 'violet',
  },
  {
    id: 'preset-casos-trampa',
    name: 'Intensivo Casos Complejos',
    specialties: [
      Specialty.NEUROLOGY,
      Specialty.DIGESTIVE_SURGERY,
      Specialty.GYNECOLOGY,
      Specialty.PEDIATRICS,
    ],
    difficulty: Difficulty.ADVANCED,
    questionCount: 8,
    pastelTheme: 'amber',
  },
  {
    id: 'preset-simulacro-global',
    name: 'Bloque Mixto Global',
    specialties: Object.values(Specialty),
    difficulty: Difficulty.RANDOM,
    questionCount: 10,
    pastelTheme: 'emerald',
  },
];

const PASTEL_CARD_STYLES: Record<
  SmartBlockPreset['pastelTheme'],
  {
    card: string;
    activeRing: string;
    iconBox: string;
    pill: string;
    playBtn: string;
  }
> = {
  violet: {
    card: 'bg-violet-100/85 hover:bg-violet-200/75 border-violet-200 text-violet-950',
    activeRing: 'ring-2 ring-violet-400 border-violet-400 bg-violet-100',
    iconBox: 'bg-white/90 border-violet-200 text-violet-700',
    pill: 'bg-white/85 border-violet-200 text-violet-900',
    playBtn:
      'bg-violet-200/90 hover:bg-violet-300 text-violet-950 border-violet-300',
  },
  sky: {
    card: 'bg-sky-100/85 hover:bg-sky-200/75 border-sky-200 text-sky-950',
    activeRing: 'ring-2 ring-sky-400 border-sky-400 bg-sky-100',
    iconBox: 'bg-white/90 border-sky-200 text-sky-700',
    pill: 'bg-white/85 border-sky-200 text-sky-900',
    playBtn: 'bg-sky-200/90 hover:bg-sky-300 text-sky-950 border-sky-300',
  },
  emerald: {
    card: 'bg-emerald-100/85 hover:bg-emerald-200/75 border-emerald-200 text-emerald-950',
    activeRing: 'ring-2 ring-emerald-400 border-emerald-400 bg-emerald-100',
    iconBox: 'bg-white/90 border-emerald-200 text-emerald-700',
    pill: 'bg-white/85 border-emerald-200 text-emerald-900',
    playBtn:
      'bg-emerald-200/90 hover:bg-emerald-300 text-emerald-950 border-emerald-300',
  },
  amber: {
    card: 'bg-amber-100/85 hover:bg-amber-200/75 border-amber-200 text-amber-950',
    activeRing: 'ring-2 ring-amber-400 border-amber-400 bg-amber-100',
    iconBox: 'bg-white/90 border-amber-200 text-amber-700',
    pill: 'bg-white/85 border-amber-200 text-amber-900',
    playBtn:
      'bg-amber-200/90 hover:bg-amber-300 text-amber-950 border-amber-300',
  },
  rose: {
    card: 'bg-rose-100/85 hover:bg-rose-200/75 border-rose-200 text-rose-950',
    activeRing: 'ring-2 ring-rose-400 border-rose-400 bg-rose-100',
    iconBox: 'bg-white/90 border-rose-200 text-rose-700',
    pill: 'bg-white/85 border-rose-200 text-rose-900',
    playBtn: 'bg-rose-200/90 hover:bg-rose-300 text-rose-950 border-rose-300',
  },
  pink: {
    card: 'bg-pink-100/85 hover:bg-pink-200/75 border-pink-200 text-pink-950',
    activeRing: 'ring-2 ring-pink-400 border-pink-400 bg-pink-100',
    iconBox: 'bg-white/90 border-pink-200 text-pink-700',
    pill: 'bg-white/85 border-pink-200 text-pink-900',
    playBtn: 'bg-pink-200/90 hover:bg-pink-300 text-pink-950 border-pink-300',
  },
};

const QUESTION_COUNT_OPTIONS = [3, 4, 5, 6, 8, 10, 12];

export const SmartBlockPanel: React.FC<SmartBlockPanelProps> = ({
  onStartSmartBlock,
  isLoading = false,
}) => {
  const [presets, setPresets] = useState<SmartBlockPreset[]>(() => {
    try {
      const raw = localStorage.getItem(SMART_PRESETS_STORAGE_KEY);
      if (!raw) return DEFAULT_SMART_PRESETS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : DEFAULT_SMART_PRESETS;
    } catch {
      return DEFAULT_SMART_PRESETS;
    }
  });

  const [selectedSpecialties, setSelectedSpecialties] = useState<Specialty[]>(
    () => {
      try {
        const raw = localStorage.getItem(SMART_LAST_CONFIG_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            Array.isArray(parsed?.specialties) &&
            parsed.specialties.length > 0
          ) {
            return parsed.specialties;
          }
        }
      } catch {
        // Ignore
      }
      return [
        Specialty.DIGESTIVE_SURGERY,
        Specialty.CARDIOLOGY,
        Specialty.INTERNAL_MEDICINE,
      ];
    }
  );

  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(
    () => {
      try {
        const raw = localStorage.getItem(SMART_LAST_CONFIG_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed?.difficulty &&
            Object.values(Difficulty).includes(parsed.difficulty)
          ) {
            return parsed.difficulty;
          }
        }
      } catch {
        // Ignore
      }
      return Difficulty.RANDOM;
    }
  );

  const [questionCount, setQuestionCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(SMART_LAST_CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          typeof parsed?.questionCount === 'number' &&
          parsed.questionCount >= 1
        ) {
          return parsed.questionCount;
        }
      }
    } catch {
      // Ignore
    }
    return 6;
  });

  const [activePresetId, setActivePresetId] = useState<string>(
    'preset-troncales-mir'
  );
  const [isBuilderExpanded, setIsBuilderExpanded] = useState<boolean>(true);
  const [customPresetName, setCustomPresetName] = useState<string>('');
  const [showSaveInput, setShowSaveInput] = useState<boolean>(false);

  // Modo de generación: Bloques estándar (0 tokens) vs Refuerzo IA por Tema (Configuración Maestra / PRO)
  const [activeTabMode, setActiveTabMode] = useState<'presets' | 'topic_ai'>(
    'presets'
  );
  const [customTopicInput, setCustomTopicInput] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(
        SMART_LAST_CONFIG_STORAGE_KEY,
        JSON.stringify({
          specialties: selectedSpecialties,
          difficulty: selectedDifficulty,
          questionCount,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [selectedSpecialties, selectedDifficulty, questionCount]);

  const persistPresets = (next: SmartBlockPreset[]) => {
    setPresets(next);
    try {
      localStorage.setItem(SMART_PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleSpecialty = (spec: Specialty) => {
    setActivePresetId('custom');
    setSelectedSpecialties((prev) => {
      if (prev.includes(spec)) {
        if (prev.length === 1) return prev; // Keep at least 1 specialty active
        return prev.filter((s) => s !== spec);
      }
      return [...prev, spec];
    });
  };

  const handleSelectAllSpecialties = () => {
    setActivePresetId('custom');
    setSelectedSpecialties(Object.values(Specialty));
  };

  const handleApplyPreset = (preset: SmartBlockPreset) => {
    setActivePresetId(preset.id);
    setSelectedSpecialties(preset.specialties);
    setSelectedDifficulty(preset.difficulty);
    setQuestionCount(preset.questionCount);
  };

  const handleQuickLaunchPreset = (
    e: React.MouseEvent,
    preset: SmartBlockPreset
  ) => {
    e.stopPropagation();
    handleApplyPreset(preset);
    onStartSmartBlock({
      specialties: preset.specialties,
      difficulty: preset.difficulty,
      questionCount: preset.questionCount,
      presetName: preset.name,
    });
  };

  const handleSaveCustomPreset = () => {
    const trimmed = customPresetName.trim();
    if (!trimmed) return;
    const themes: SmartBlockPreset['pastelTheme'][] = [
      'rose',
      'pink',
      'violet',
      'sky',
      'emerald',
      'amber',
    ];
    const newPreset: SmartBlockPreset = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      specialties: selectedSpecialties,
      difficulty: selectedDifficulty,
      questionCount,
      pastelTheme: themes[presets.length % themes.length],
      isCustom: true,
    };
    const next = [newPreset, ...presets];
    persistPresets(next);
    setActivePresetId(newPreset.id);
    setCustomPresetName('');
    setShowSaveInput(false);
  };

  const handleDeleteCustomPreset = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const next = presets.filter((p) => p.id !== id);
    persistPresets(next);
    if (activePresetId === id && next.length > 0) {
      handleApplyPreset(next[0]);
    }
  };

  const handleStartConfiguredBlock = () => {
    if (activeTabMode === 'topic_ai') {
      const targetTopic =
        customTopicInput.trim() || 'Acidosis metabólica y Anion Gap';
      onStartSmartBlock({
        specialties: [Specialty.INTERNAL_MEDICINE],
        difficulty: selectedDifficulty,
        questionCount: Math.min(questionCount, 6),
        customTopic: targetTopic,
        presetName: `Refuerzo IA: ${targetTopic}`,
      });
      return;
    }

    const matchedPreset = presets.find((p) => p.id === activePresetId);
    onStartSmartBlock({
      specialties: selectedSpecialties,
      difficulty: selectedDifficulty,
      questionCount,
      presetName: matchedPreset?.name,
    });
  };

  const allSpecialtiesList = Object.values(Specialty);

  return (
    <div className="rounded-3xl bg-violet-100/75 border-2 border-violet-200 p-3.5 shadow-2xs space-y-3 font-ui">
      {/* Cabecera del Bloque Inteligente */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-white/90 border-2 border-violet-200 flex items-center justify-center shrink-0 shadow-2xs">
            <Zap className="w-4 h-4 text-violet-700 fill-violet-200" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-xs sm:text-sm font-bold text-violet-950 font-elegant">
                Bloque Inteligente MIR
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-white/90 border border-violet-200 text-[9px] font-mono font-bold uppercase text-violet-800">
                {activeTabMode === 'topic_ai' ? 'Plan Maestro · PRO' : 'Inicio Rápido'}
              </span>
            </div>
            <p className="text-[11px] text-violet-900/80 truncate">
              {activeTabMode === 'topic_ai'
                ? 'Casos clínicos inéditos generados por IA para reforzar debilidades'
                : 'Preconfigura especialidades, dificultad y nº de preguntas'}
            </p>
          </div>
        </div>

        {activeTabMode === 'presets' && (
          <button
            type="button"
            onClick={() => setIsBuilderExpanded((prev) => !prev)}
            className="px-2.5 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-violet-200 text-violet-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs transition-colors"
            title={
              isBuilderExpanded
                ? 'Ocultar ajustes detallados'
                : 'Personalizar combinación'
            }
          >
            <SlidersHorizontal className="w-3 h-3 text-violet-700" />
            <span>{isBuilderExpanded ? 'Ajustes' : 'Configurar'}</span>
            {isBuilderExpanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        )}
      </div>

      {/* Selector de Modo: Bloques Rápidos (0 tokens) vs Refuerzo IA por Tema */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-white/80 border border-violet-200 gap-1 text-[11px] font-bold">
        <button
          type="button"
          onClick={() => setActiveTabMode('presets')}
          className={`py-1.5 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTabMode === 'presets'
              ? 'bg-violet-200 text-violet-950 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-violet-700" />
          <span>Bloques Rápidos (0 tokens)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTabMode('topic_ai')}
          className={`py-1.5 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTabMode === 'topic_ai'
              ? 'bg-purple-200 text-purple-950 shadow-2xs'
              : 'text-purple-700 hover:text-purple-900 hover:bg-white/60'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-700" />
          <span>Refuerzo IA Tema</span>
          <span className="px-1.5 py-0.2 rounded-md bg-purple-700 text-white text-[9px] font-mono">
            PRO
          </span>
        </button>
      </div>

      {activeTabMode === 'topic_ai' ? (
        /* MODO 2: GENERADOR IA POR TEMA ESPECÍFICO / DEBILIDADES (Plan Maestro / Para pagos) */
        <div className="rounded-2xl bg-white/95 border-2 border-purple-300 p-3.5 space-y-3 shadow-2xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>Tema específico o debilidad a entrenar con IA:</span>
              </label>
              <span className="text-[10px] font-mono font-semibold text-purple-700">
                Plan Maestro
              </span>
            </div>
            <p className="text-[10.5px] text-slate-500 leading-snug">
              {isDemoMode
                ? 'Public demo: this control does not call a model. It loads a fictional sample case.'
                : 'En la configuración maestra esto se vincula a tu suscripción. Las preguntas estándar usan el banco instantáneo de 0 tokens.'}
            </p>
          </div>

          <input
            type="text"
            value={customTopicInput}
            onChange={(e) => setCustomTopicInput(e.target.value)}
            placeholder="Ej: Acidosis metabólica con anion gap elevado, Shock séptico, Criterios de Duke..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-400 bg-purple-50/40 text-slate-900 font-medium font-elegant"
          />

          {/* Temas sugeridos de alto rendimiento */}
          <div className="space-y-1.5">
            <span className="text-[10.5px] font-bold text-slate-600 block">
              Sugerencias de temas frecuentemente fallados en el MIR:
            </span>
            <div className="flex flex-wrap gap-1">
              {HIGH_YIELD_WEAK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setCustomTopicInput(topic)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-colors cursor-pointer text-left ${
                    customTopicInput === topic
                      ? 'bg-purple-200 border-purple-400 text-purple-950 font-bold'
                      : 'bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-900'
                  }`}
                >
                  ⚡ {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Dificultad para el tema IA */}
          <div className="space-y-1.5 pt-1 border-t border-purple-100">
            <div className="text-[11px] font-bold text-slate-700">
              Nivel de exigencia para este tema:
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.entries(SHORT_DIFFICULTY_LABELS).map(([diffKey, val]) => {
                const isSelected = selectedDifficulty === diffKey;
                return (
                  <button
                    key={diffKey}
                    type="button"
                    onClick={() => setSelectedDifficulty(diffKey as Difficulty)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-200 border-purple-400 text-purple-950 shadow-2xs font-bold'
                        : 'bg-slate-50 hover:bg-purple-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {val.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* MODO 1: PRESETS RÁPIDOS TRADICIONALES */
        <>
          {/* Cuadrícula de Presets Inteligentes (1 clic para seleccionar o lanzar directo) */}
          <div className="grid grid-cols-2 gap-2">
        {presets.map((preset) => {
          const style = PASTEL_CARD_STYLES[preset.pastelTheme];
          const isSelected = activePresetId === preset.id;
          const diffInfo = SHORT_DIFFICULTY_LABELS[preset.difficulty];
          return (
            <div
              key={preset.id}
              onClick={() => handleApplyPreset(preset)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleApplyPreset(preset);
                }
              }}
              className={`rounded-2xl border-2 p-2.5 transition-all cursor-pointer shadow-2xs flex flex-col justify-between gap-2 ${
                style.card
              } ${isSelected ? style.activeRing : ''}`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold leading-tight truncate">
                    {preset.name}
                  </div>
                  <div className="text-[10px] opacity-80 truncate mt-0.5">
                    {preset.specialties.length === allSpecialtiesList.length
                      ? 'Todas las especialidades (8)'
                      : `${preset.specialties.length} esp. · ${diffInfo.short}`}
                  </div>
                </div>

                {preset.isCustom && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCustomPreset(e, preset.id)}
                    className="p-1 rounded-lg bg-white/80 hover:bg-rose-100 text-rose-700 cursor-pointer shrink-0"
                    title="Eliminar preset guardado"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-1 pt-0.5">
                <span
                  className={`px-2 py-0.5 rounded-lg border font-mono text-[10px] font-bold ${style.pill}`}
                >
                  {preset.questionCount} casos
                </span>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={(e) => handleQuickLaunchPreset(e, preset)}
                  className={`px-2 py-1 rounded-xl border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-transform active:scale-95 ${style.playBtn}`}
                  title={`Iniciar ahora: ${preset.name}`}
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Iniciar</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configurador Personalizado Desplegable */}
      {isBuilderExpanded && (
        <div className="bg-white/92 rounded-2xl border-2 border-violet-200/90 p-3 space-y-3 shadow-2xs">
          {/* 1. Combinación de Especialidades */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-violet-600" />
                <span>
                  1. Combinación de Especialidades ({selectedSpecialties.length}
                  /{allSpecialtiesList.length})
                </span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSelectAllSpecialties}
                  className="px-2 py-0.5 rounded-lg bg-violet-100 hover:bg-violet-200 text-violet-950 text-[10px] font-bold cursor-pointer"
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePresetId('custom');
                    setSelectedSpecialties([selectedSpecialties[0]]);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                >
                  Solo 1
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {allSpecialtiesList.map((spec) => {
                const isChecked = selectedSpecialties.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => handleToggleSpecialty(spec)}
                    aria-pressed={isChecked}
                    className={`px-2.5 py-1.5 rounded-xl border text-left text-[10px] font-bold flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                      isChecked
                        ? 'bg-pink-100/90 border-pink-300 text-pink-950 shadow-2xs'
                        : 'bg-slate-50/90 hover:bg-pink-50/50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <span className="truncate">
                      {SHORT_SPECIALTY_LABELS[spec]}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                        isChecked
                          ? 'bg-pink-500 border-pink-600 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {isChecked && <Check className="w-2.5 h-2.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Nivel de Dificultad */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-sky-600" />
              <span>2. Nivel de Dificultad</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.values(Difficulty).map((diff) => {
                const isSelected = selectedDifficulty === diff;
                const info = SHORT_DIFFICULTY_LABELS[diff];
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      setActivePresetId('custom');
                      setSelectedDifficulty(diff);
                    }}
                    aria-pressed={isSelected}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-100 border-sky-300 text-sky-950 ring-1 ring-sky-300 shadow-2xs'
                        : 'bg-slate-50 hover:bg-sky-50/60 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="block text-[10px] font-bold leading-tight">
                      {info.short}
                    </span>
                    <span className="block text-[9px] opacity-75 mt-0.5">
                      {info.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Total de Preguntas del Bloque */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-emerald-600" />
                <span>3. Total de Preguntas</span>
              </span>
              <span className="font-mono text-[10px] font-bold text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded-lg border border-emerald-200">
                ~{Math.max(3, Math.round(questionCount * 1.5))} min estimados
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {QUESTION_COUNT_OPTIONS.map((cnt) => {
                const isSelected = questionCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      setActivePresetId('custom');
                      setQuestionCount(cnt);
                    }}
                    className={`py-1.5 rounded-xl font-mono text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-200 border-emerald-400 text-emerald-950 shadow-2xs scale-[1.03]'
                        : 'bg-slate-50 hover:bg-emerald-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Guardar como nuevo Preset */}
          <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
            {!showSaveInput ? (
              <button
                type="button"
                onClick={() => setShowSaveInput(true)}
                className="px-2.5 py-1 rounded-xl bg-amber-100/90 hover:bg-amber-200/90 border border-amber-200 text-amber-950 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-amber-700" />
                <span>Guardar combinación como Preset</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 w-full">
                <input
                  type="text"
                  value={customPresetName}
                  onChange={(e) => setCustomPresetName(e.target.value)}
                  placeholder="Ej: Mi Repaso Cardio + Neuro"
                  maxLength={28}
                  className="flex-1 px-2.5 py-1 rounded-xl border border-violet-200 bg-violet-50/50 text-xs text-slate-800 focus:outline-none focus:border-violet-400"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomPreset}
                  className="px-2.5 py-1 rounded-xl bg-emerald-200 hover:bg-emerald-300 border border-emerald-300 text-emerald-950 text-[10px] font-bold cursor-pointer"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSaveInput(false);
                    setCustomPresetName('');
                  }}
                  className="px-2 py-1 rounded-xl bg-slate-100 text-slate-600 text-[10px] font-bold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      </>
      )}

      {/* Botón CTA Principal para lanzar el Bloque Inteligente configurado */}
      <button
        type="button"
        disabled={isLoading}
        onClick={handleStartConfiguredBlock}
        className={`w-full py-2.5 px-4 rounded-2xl border-2 font-bold text-xs shadow-2xs transition-all hover:-translate-y-0.5 flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 ${
          activeTabMode === 'topic_ai'
            ? 'bg-purple-200 hover:bg-purple-300 border-purple-400 text-purple-950'
            : 'bg-pink-200 hover:bg-pink-300 border-pink-300 text-pink-950'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-xl bg-white/90 border border-slate-200 flex items-center justify-center shrink-0">
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-purple-700 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-purple-700" />
            )}
          </span>
          <span className="truncate">
            {isLoading
              ? 'Preparando Casos con IA...'
              : activeTabMode === 'topic_ai'
              ? `Generar Casos con IA · ${customTopicInput.trim() || 'Debilidad Seleccionada'}`
              : `Iniciar Bloque Inteligente (${questionCount} casos · ${selectedSpecialties.length} esp.)`}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-lg bg-white/85 border border-slate-200 font-mono text-[10px] font-bold shrink-0">
          {SHORT_DIFFICULTY_LABELS[selectedDifficulty].short} →
        </span>
      </button>
    </div>
  );
};

export default SmartBlockPanel;
