import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Stethoscope,
  RotateCcw,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Mail,
  Sparkles,
  SlidersHorizontal,
  Clock,
  Play,
  Pause,
  CheckCircle2,
  History,
  Brain,
  Maximize2,
  Heart,
  Layers,
  BookOpen,
  BarChart3,
  PlusCircle,
  LayoutGrid,
  Bell,
  BellRing,
  Flame,
  X,
  Palette,
} from 'lucide-react';
import SpecialtySelector from './components/SpecialtySelector';
import QuestionDisplay from './components/QuestionDisplay';
import QuantitySelector from './components/QuantitySelector';
import DifficultySelector from './components/DifficultySelector';
import SimulationStatsBar, {
  formatTimerDisplay,
} from './components/SimulationStatsBar';
import { HistoryView } from './components/HistoryView';
import PerformanceAnalyzerD3 from './components/PerformanceAnalyzerD3';
import FavoritesView from './components/FavoritesView';
import MicroReviewPanel from './components/MicroReviewPanel';
import FlashcardView from './components/FlashcardView';
import SmartBlockPanel from './components/SmartBlockPanel';
import {
  generateStep2Questions,
  generateSmartBlockQuestions,
  generateTopicQuestions,
  SAMPLE_MIR_QUESTIONS,
} from './services/geminiService';
import { DEMO_DISCLAIMER, isDemoMode } from './demoMode';
import {
  getCuratedMirQuestions,
  getCuratedMultiSpecialtyMirQuestions,
} from './serverMirBank';
import {
  getDemoMultiSpecialtyQuestions,
  getDemoQuestions,
} from './data/demoQuestionBank';
import {
  QuestionData,
  Specialty,
  Difficulty,
  QuestionFocusFilter,
  UserQuestionState,
  BlockHistoryEntry,
  FavoriteQuestionEntry,
  SrsRating,
} from './types';

type AppPage =
  | 'inicio'
  | 'creador'
  | 'pizarra'
  | 'netas'
  | 'favoritos'
  | 'flashcards'
  | 'historial'
  | 'metodo';

type ColorTheme = 'rosado' | 'lila' | 'negro' | 'navy';

const COLOR_THEME_STORAGE_KEY = 'simula_mir_color_theme_v1';

const COLOR_THEME_OPTIONS: {
  id: ColorTheme;
  label: string;
  swatchClass: string;
  ringClass: string;
}[] = [
  {
    id: 'rosado',
    label: 'Rosado',
    swatchClass: 'bg-[#ec4899] border-[#fbcfe8]',
    ringClass: 'ring-[#ec4899]',
  },
  {
    id: 'lila',
    label: 'Lila',
    swatchClass: 'bg-[#8b5cf6] border-[#ddd6fe]',
    ringClass: 'ring-[#8b5cf6]',
  },
  {
    id: 'negro',
    label: 'Negro',
    swatchClass: 'bg-[#18181b] border-[#d4d4d8]',
    ringClass: 'ring-[#18181b]',
  },
  {
    id: 'navy',
    label: 'Azul Navy',
    swatchClass: 'bg-[#1e3a8a] border-[#bfdbfe]',
    ringClass: 'ring-[#1e3a8a]',
  },
];

const loadInitialColorTheme = (): ColorTheme => {
  try {
    const raw = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (
      raw === 'rosado' ||
      raw === 'lila' ||
      raw === 'negro' ||
      raw === 'navy'
    ) {
      return raw;
    }
    return 'rosado';
  } catch {
    return 'rosado';
  }
};

const HISTORY_STORAGE_KEY = 'simula_mir_block_history_v2';

const DEFAULT_SEED_HISTORY: BlockHistoryEntry[] = [
  {
    id: 'seed-mir-0',
    dateISO: new Date(Date.now() - 86400000 * 5).toISOString(),
    specialty: Specialty.INTERNAL_MEDICINE,
    totalQuestions: 5,
    correctCount: 2,
    wrongCount: 2,
    blankCount: 1,
    secondsElapsed: 310,
    netScore: 1.33,
  },
  {
    id: 'seed-mir-1',
    dateISO: new Date(Date.now() - 86400000 * 3).toISOString(),
    specialty: Specialty.CARDIOLOGY,
    totalQuestions: 5,
    correctCount: 3,
    wrongCount: 2,
    blankCount: 0,
    secondsElapsed: 265,
    netScore: 2.33,
  },
  {
    id: 'seed-mir-2',
    dateISO: new Date(Date.now() - 86400000 * 2).toISOString(),
    specialty: Specialty.CARDIOLOGY,
    totalQuestions: 5,
    correctCount: 4,
    wrongCount: 1,
    blankCount: 0,
    secondsElapsed: 245,
    netScore: 3.67,
  },
  {
    id: 'seed-mir-3',
    dateISO: new Date(Date.now() - 86400000).toISOString(),
    specialty: Specialty.NEUROLOGY,
    totalQuestions: 3,
    correctCount: 3,
    wrongCount: 0,
    blankCount: 0,
    secondsElapsed: 138,
    netScore: 3.0,
  },
];

const loadInitialHistory = (): BlockHistoryEntry[] => {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(DEFAULT_SEED_HISTORY)
      );
      return DEFAULT_SEED_HISTORY;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_SEED_HISTORY;
  } catch {
    return DEFAULT_SEED_HISTORY;
  }
};

const FAVORITES_STORAGE_KEY = 'simula_mir_favorites_v2';

const starterQuestions = (): QuestionData[] =>
  isDemoMode
    ? getDemoQuestions(Specialty.DIGESTIVE_SURGERY, 3)
    : SAMPLE_MIR_QUESTIONS;

const loadInitialFavorites = (): FavoriteQuestionEntry[] => {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) {
      const seedFav: FavoriteQuestionEntry[] = starterQuestions()
        .slice(0, 2)
        .map((q, idx) => ({
        id: `fav-seed-${idx + 1}`,
        savedAtISO: new Date(Date.now() - 3600000 * (idx + 2)).toISOString(),
        specialty:
          idx === 0 ? Specialty.DIGESTIVE_SURGERY : Specialty.CARDIOLOGY,
        questionData: q,
        srsIntervalDays: idx === 0 ? 1 : 3,
        srsRepetitions: 1,
      }));
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(seedFav));
      return seedFav;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const QUICK_NOTES_STORAGE_KEY = 'simula_mir_quick_notes_v1';

const loadSavedQuickNotesMap = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(QUICK_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

interface DailyReminderConfig {
  enabled: boolean;
  reminderTime: string;
  dailyGoalBlocks: number;
  dismissedDate: string;
  lastTriggeredMinute: string;
}

const DAILY_REMINDER_STORAGE_KEY = 'simula_mir_daily_reminder_v1';

const getLocalTodayKey = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const loadInitialDailyReminder = (): DailyReminderConfig => {
  const fallback: DailyReminderConfig = {
    enabled: true,
    reminderTime: '20:00',
    dailyGoalBlocks: 1,
    dismissedDate: '',
    lastTriggeredMinute: '',
  };
  try {
    const raw = localStorage.getItem(DAILY_REMINDER_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed?.enabled === 'boolean' ? parsed.enabled : true,
      reminderTime:
        typeof parsed?.reminderTime === 'string' && parsed.reminderTime
          ? parsed.reminderTime
          : '20:00',
      dailyGoalBlocks:
        typeof parsed?.dailyGoalBlocks === 'number' &&
        parsed.dailyGoalBlocks > 0
          ? parsed.dailyGoalBlocks
          : 1,
      dismissedDate:
        typeof parsed?.dismissedDate === 'string' ? parsed.dismissedDate : '',
      lastTriggeredMinute:
        typeof parsed?.lastTriggeredMinute === 'string'
          ? parsed.lastTriggeredMinute
          : '',
    };
  } catch {
    return fallback;
  }
};

const createInitialUserStates = (
  questions: QuestionData[],
  revealFirst = false
): Record<number, UserQuestionState> => {
  const savedNotes = loadSavedQuickNotesMap();
  const map: Record<number, UserQuestionState> = {};
  questions.forEach((q, idx) => {
    map[idx] = {
      selectedOption: null,
      isSkipped: false,
      isRevealed: revealFirst && idx === 0,
      struckOptions: [],
      quickNote: savedNotes[q.question] || '',
    };
  });
  return map;
};

const App: React.FC = () => {
  const [activePage, setActivePage] = useState<AppPage>('inicio');
  const [colorTheme, setColorTheme] = useState<ColorTheme>(() =>
    loadInitialColorTheme()
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorTheme);
    try {
      localStorage.setItem(COLOR_THEME_STORAGE_KEY, colorTheme);
    } catch {
      // Ignore storage errors
    }
  }, [colorTheme]);

  const [specialty, setSpecialty] = useState<Specialty | null>(
    Specialty.DIGESTIVE_SURGERY
  );
  const [quantity, setQuantity] = useState<number | null>(3);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.RANDOM);
  const [focusFilter, setFocusFilter] = useState<QuestionFocusFilter>(
    QuestionFocusFilter.ALL
  );

  const [questionsData, setQuestionsData] = useState<QuestionData[]>(() =>
    starterQuestions()
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [swipeDirection, setSwipeDirection] = useState<number>(1);
  const [userStates, setUserStates] = useState<
    Record<number, UserQuestionState>
  >(() => createInitialUserStates(starterQuestions(), false));

  // Cronómetro global del bloque actual
  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(true);

  // Historial de bloques completados
  const [blockHistory, setBlockHistory] = useState<BlockHistoryEntry[]>(() =>
    loadInitialHistory()
  );
  const [hasSavedCurrentBlock, setHasSavedCurrentBlock] =
    useState<boolean>(false);

  // Preguntas favoritas guardadas
  const [favoriteQuestions, setFavoriteQuestions] = useState<
    FavoriteQuestionEntry[]
  >(() => loadInitialFavorites());

  // Opciones de visualización en Pizarra (compacto móvil por defecto)
  const [autoDissect, setAutoDissect] = useState<boolean>(true);
  const [smartLearningEnabled, setSmartLearningEnabled] =
    useState<boolean>(true);
  const [isMicroReviewDismissed, setIsMicroReviewDismissed] =
    useState<boolean>(false);
  const [showQuickCreatorInPizarra, setShowQuickCreatorInPizarra] =
    useState<boolean>(false);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);

  useEffect(() => {
    if (!isFocusMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFocusMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFocusMode]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  const totalQuestions = questionsData.length;
  let completedCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;

  questionsData.forEach((q, idx) => {
    const st = userStates[idx];
    if (st?.isRevealed) {
      completedCount += 1;
      if (st.isSkipped || !st.selectedOption) {
        blankCount += 1;
      } else if (st.selectedOption === q.correctAnswerKey) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    }
  });

  const isBlockCompleted =
    totalQuestions > 0 && completedCount === totalQuestions;
  const netScore = Number((correctCount - wrongCount / 3).toFixed(2));
  const formattedNetScore =
    netScore % 1 === 0 ? netScore.toFixed(0) : netScore.toFixed(2);

  // Estado del Recordatorio Diario ('Bloque MIR del día')
  const [dailyReminder, setDailyReminder] = useState<DailyReminderConfig>(() =>
    loadInitialDailyReminder()
  );
  const [showDailyReminderBanner, setShowDailyReminderBanner] =
    useState<boolean>(false);
  const [showReminderSettings, setShowReminderSettings] =
    useState<boolean>(false);

  const persistDailyReminder = useCallback((next: DailyReminderConfig) => {
    setDailyReminder(next);
    try {
      localStorage.setItem(DAILY_REMINDER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const todayKey = getLocalTodayKey();

  const blocksCompletedToday = useMemo(() => {
    const todayDateStr = new Date().toDateString();
    const countInHistory = blockHistory.filter((entry) => {
      const d = new Date(entry.dateISO);
      return !Number.isNaN(d.getTime()) && d.toDateString() === todayDateStr;
    }).length;
    return isBlockCompleted && !hasSavedCurrentBlock
      ? countInHistory + 1
      : countInHistory;
  }, [blockHistory, isBlockCompleted, hasSavedCurrentBlock]);

  const isDailyGoalMet = blocksCompletedToday >= dailyReminder.dailyGoalBlocks;

  // Racha de días consecutivos completando bloques MIR
  const streakDays = useMemo(() => {
    const activeDates = new Set<string>();
    blockHistory.forEach((entry) => {
      const d = new Date(entry.dateISO);
      if (!Number.isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        activeDates.add(`${y}-${m}-${day}`);
      }
    });
    if (isBlockCompleted) {
      activeDates.add(getLocalTodayKey());
    }

    let streak = 0;
    const cursor = new Date();
    const cursorKey = `${cursor.getFullYear()}-${String(
      cursor.getMonth() + 1
    ).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;

    // Si hoy aún no se ha completado, empezar a contar desde ayer para mostrar la racha activa en juego
    if (!activeDates.has(cursorKey)) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (true) {
      const key = `${cursor.getFullYear()}-${String(
        cursor.getMonth() + 1
      ).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      if (activeDates.has(key)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [blockHistory, isBlockCompleted]);

  // Mostrar notificación en pantalla al abrir el app si el bloque diario está pendiente, y a la hora programada
  useEffect(() => {
    if (
      dailyReminder.enabled &&
      !isDailyGoalMet &&
      dailyReminder.dismissedDate !== todayKey
    ) {
      const timer = window.setTimeout(() => {
        setShowDailyReminderBanner(true);
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [
    dailyReminder.enabled,
    dailyReminder.dismissedDate,
    isDailyGoalMet,
    todayKey,
  ]);

  useEffect(() => {
    if (!dailyReminder.enabled) return;
    const checkReminderClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const minuteStamp = `${getLocalTodayKey()}T${currentHHMM}`;

      if (
        currentHHMM === dailyReminder.reminderTime &&
        dailyReminder.lastTriggeredMinute !== minuteStamp &&
        !isDailyGoalMet
      ) {
        persistDailyReminder({
          ...dailyReminder,
          lastTriggeredMinute: minuteStamp,
        });
        setShowDailyReminderBanner(true);

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Simula_MIR · Bloque MIR del Día', {
              body: '¡Hora de tu bloque MIR diario! Mantén tu constancia resolviendo tus casos clínicos de hoy.',
            });
          } catch {
            // Ignore notification errors in sandboxed frames
          }
        }
      }
    };

    const interval = window.setInterval(checkReminderClock, 20000);
    return () => window.clearInterval(interval);
  }, [dailyReminder, isDailyGoalMet, persistDailyReminder]);

  const handleDismissReminderForToday = useCallback(() => {
    setShowDailyReminderBanner(false);
    setShowReminderSettings(false);
    persistDailyReminder({
      ...dailyReminder,
      dismissedDate: getLocalTodayKey(),
    });
  }, [dailyReminder, persistDailyReminder]);

  const persistHistory = useCallback((nextHistory: BlockHistoryEntry[]) => {
    setBlockHistory(nextHistory);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleSaveCurrentBlockToHistory = useCallback(() => {
    if (hasSavedCurrentBlock || completedCount === 0) return;
    const newEntry: BlockHistoryEntry = {
      id: `mir-block-${Date.now()}`,
      dateISO: new Date().toISOString(),
      specialty: specialty || 'Digestivo y Cirugía General',
      totalQuestions,
      correctCount,
      wrongCount,
      blankCount:
        blankCount + Math.max(0, totalQuestions - completedCount),
      secondsElapsed,
      netScore,
    };
    const updated = [newEntry, ...blockHistory];
    persistHistory(updated);
    setHasSavedCurrentBlock(true);
  }, [
    hasSavedCurrentBlock,
    completedCount,
    specialty,
    totalQuestions,
    correctCount,
    wrongCount,
    blankCount,
    secondsElapsed,
    netScore,
    blockHistory,
    persistHistory,
  ]);

  // Al completar todas las preguntas del bloque, pausar el cronómetro y guardar automáticamente en el Historial
  useEffect(() => {
    if (isBlockCompleted) {
      setIsTimerRunning(false);
      if (!hasSavedCurrentBlock) {
        handleSaveCurrentBlockToHistory();
      }
    }
  }, [isBlockCompleted, hasSavedCurrentBlock, handleSaveCurrentBlockToHistory]);

  useEffect(() => {
    if (!isTimerRunning || isBlockCompleted) return;
    const interval = window.setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning, isBlockCompleted]);

  const handleDeleteHistoryEntry = useCallback(
    (id: string) => {
      const next = blockHistory.filter((item) => item.id !== id);
      persistHistory(next);
    },
    [blockHistory, persistHistory]
  );

  const handleClearHistory = useCallback(() => {
    persistHistory([]);
  }, [persistHistory]);

  const navigateToQuestion = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= questionsData.length) return;
      setSwipeDirection(nextIndex > currentQuestionIndex ? 1 : -1);
      setCurrentQuestionIndex(nextIndex);
    },
    [currentQuestionIndex, questionsData.length]
  );

  const handleSwipeNext = useCallback(() => {
    if (currentQuestionIndex < questionsData.length - 1) {
      setSwipeDirection(1);
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  }, [currentQuestionIndex, questionsData.length]);

  const handleSwipePrev = useCallback(() => {
    if (currentQuestionIndex > 0) {
      setSwipeDirection(-1);
      setCurrentQuestionIndex((prev) => prev - 1);
    }
  }, [currentQuestionIndex]);

  const handleGenerateQuestions = useCallback(async () => {
    if (!specialty || !quantity) {
      setError('Selecciona una especialidad y el número de preguntas.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await generateStep2Questions(
        specialty,
        quantity,
        difficulty,
        focusFilter
      );
      setQuestionsData(data);
      setCurrentQuestionIndex(0);
      setSwipeDirection(1);
      setUserStates(createInitialUserStates(data, false));
      setSecondsElapsed(0);
      setIsTimerRunning(true);
      setHasSavedCurrentBlock(false);
      setIsMicroReviewDismissed(false);
      setShowQuickCreatorInPizarra(false);
      setActivePage('pizarra');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isRateLimit = /rate|exceeded|quota|429/i.test(msg);
      if (isRateLimit) {
        // Fallback automático al banco calibrado si se alcanza límite de velocidad
        const fallback = isDemoMode
          ? getDemoQuestions(specialty, quantity)
          : getCuratedMirQuestions(specialty, quantity);
        setQuestionsData(fallback);
        setCurrentQuestionIndex(0);
        setSwipeDirection(1);
        setUserStates(createInitialUserStates(fallback, false));
        setSecondsElapsed(0);
        setIsTimerRunning(true);
        setActivePage('pizarra');
        setError(null);
      } else {
        setError(msg || 'Error al generar las preguntas.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [specialty, quantity, difficulty, focusFilter]);

  const handleStartSmartBlock = useCallback(
    async (config: {
      specialties: Specialty[];
      difficulty: Difficulty;
      questionCount: number;
      presetName?: string;
      customTopic?: string;
    }) => {
      const primarySpec =
        config.specialties[0] || Specialty.DIGESTIVE_SURGERY;
      setSpecialty(primarySpec);
      setQuantity(config.questionCount);
      setDifficulty(config.difficulty);
      setIsLoading(true);
      setError(null);

      try {
        let data: QuestionData[];
        if (config.customTopic) {
          data = await generateTopicQuestions(
            config.customTopic,
            config.questionCount,
            config.difficulty
          );
        } else {
          data = await generateSmartBlockQuestions(
            config.specialties,
            config.questionCount,
            config.difficulty,
            focusFilter
          );
        }
        setQuestionsData(data);
        setCurrentQuestionIndex(0);
        setSwipeDirection(1);
        setUserStates(createInitialUserStates(data, false));
        setSecondsElapsed(0);
        setIsTimerRunning(true);
        setHasSavedCurrentBlock(false);
        setIsMicroReviewDismissed(false);
        setShowQuickCreatorInPizarra(false);
        setActivePage('pizarra');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const isRateLimit = /rate|exceeded|quota|429/i.test(msg);
        if (isRateLimit) {
          // Fallback automático al banco calibrado multiespecialidad si hay congestión de IA
          const fallback = isDemoMode
            ? getDemoMultiSpecialtyQuestions(
                config.specialties,
                config.questionCount
              )
            : getCuratedMultiSpecialtyMirQuestions(
                config.specialties,
                config.questionCount
              );
          setQuestionsData(fallback);
          setCurrentQuestionIndex(0);
          setSwipeDirection(1);
          setUserStates(createInitialUserStates(fallback, false));
          setSecondsElapsed(0);
          setIsTimerRunning(true);
          setActivePage('pizarra');
          setError(null);
        } else {
          setError(msg || 'Error al iniciar el Bloque Inteligente.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [focusFilter]
  );

  const handleResetStatsForCurrentBlock = () => {
    setUserStates(createInitialUserStates(questionsData, false));
    setSecondsElapsed(0);
    setIsTimerRunning(true);
    setHasSavedCurrentBlock(false);
    setIsMicroReviewDismissed(false);
    setCurrentQuestionIndex(0);
  };

  const handleSelectOption = (qIndex: number, optionKey: string) => {
    setUserStates((prev) => {
      const current = prev[qIndex] || {
        selectedOption: null,
        isSkipped: false,
        isRevealed: false,
        struckOptions: [],
      };
      return {
        ...prev,
        [qIndex]: {
          ...current,
          selectedOption: optionKey,
          isSkipped: false,
          isRevealed: true,
        },
      };
    });
  };

  const handleLeaveBlank = (qIndex: number) => {
    setUserStates((prev) => {
      const current = prev[qIndex] || {
        selectedOption: null,
        isSkipped: false,
        isRevealed: false,
        struckOptions: [],
      };
      return {
        ...prev,
        [qIndex]: {
          ...current,
          selectedOption: null,
          isSkipped: true,
          isRevealed: true,
        },
      };
    });
  };

  const handleToggleStrikeOption = (qIndex: number, optionKey: string) => {
    setUserStates((prev) => {
      const current = prev[qIndex] || {
        selectedOption: null,
        isSkipped: false,
        isRevealed: false,
        struckOptions: [],
      };
      const exists = current.struckOptions.includes(optionKey);
      const nextStruck = exists
        ? current.struckOptions.filter((k) => k !== optionKey)
        : [...current.struckOptions, optionKey];
      return {
        ...prev,
        [qIndex]: {
          ...current,
          struckOptions: nextStruck,
        },
      };
    });
  };

  const handleToggleReveal = (qIndex: number) => {
    setUserStates((prev) => {
      const current = prev[qIndex] || {
        selectedOption: null,
        isSkipped: false,
        isRevealed: false,
        struckOptions: [],
      };
      return {
        ...prev,
        [qIndex]: {
          ...current,
          isRevealed: !current.isRevealed,
        },
      };
    });
  };

  const handleUpdateQuickNote = (qIndex: number, noteText: string) => {
    const targetQ = questionsData[qIndex];
    setUserStates((prev) => {
      const current = prev[qIndex] || {
        selectedOption: null,
        isSkipped: false,
        isRevealed: false,
        struckOptions: [],
      };
      return {
        ...prev,
        [qIndex]: {
          ...current,
          quickNote: noteText,
        },
      };
    });

    if (targetQ?.question) {
      try {
        const savedNotes = loadSavedQuickNotesMap();
        if (noteText.trim()) {
          savedNotes[targetQ.question] = noteText;
        } else {
          delete savedNotes[targetQ.question];
        }
        localStorage.setItem(
          QUICK_NOTES_STORAGE_KEY,
          JSON.stringify(savedNotes)
        );
      } catch {
        // Ignore storage errors
      }
    }
  };

  const buildSurgicalReportText = () => {
    if (!questionsData || questionsData.length === 0) return '';
    const specTitle = specialty || 'Simula_MIR';
    let body = `SIMULA_MIR — DISECCIÓN QUIRÚRGICA (${specTitle.toUpperCase()})\n`;
    body += `Tiempo del bloque: ${formatTimerDisplay(secondsElapsed)} | Netas: ${formattedNetScore}/${totalQuestions}\n\n`;

    questionsData.forEach((q, index) => {
      const s = q.surgicalAnalysis;
      const note = userStates[index]?.quickNote?.trim();
      body += `====================================================\n`;
      body += `CASO #${index + 1} (${s?.questionType || 'Caso MIR'})\n`;
      body += `====================================================\n\n`;
      body += `CASO:\n${q.vignette}\n\n`;
      body += `PREGUNTA:\n${q.question}\n\n`;
      q.options.forEach((opt) => {
        body += `${opt.key}) ${opt.text}\n`;
      });
      body += `\nRESPUESTA: ${q.correctAnswerKey}\n\n`;
      if (note) {
        body += `📌 MI POST-IT (RAZONAMIENTO PERSONAL):\n${note}\n\n`;
      }
      if (s) {
        body += `• Qué dice: ${s.whatItSays}\n`;
        body += `• Qué busca: ${s.whatItSeeks}\n`;
        body += `• Enfoque: ${s.howToApproach}\n`;
        body += `• Perla MIR: ${s.mirPearl}\n\n`;
      }
    });
    return body;
  };

  const handleCopyReport = async () => {
    const text = buildSurgicalReportText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2500);
    } catch {
      // Ignore
    }
  };

  const getGmailComposeUrl = () => {
    const specTitle = specialty || 'Bloque MIR';
    const subject = `Simula_MIR - ${specTitle}`;
    const body = buildSurgicalReportText();
    return `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  const activeQuestion =
    questionsData[currentQuestionIndex] || questionsData[0];
  const activeUserState = userStates[currentQuestionIndex] || {
    selectedOption: null,
    isSkipped: false,
    isRevealed: false,
    struckOptions: [],
  };

  const persistFavorites = useCallback((nextFavs: FavoriteQuestionEntry[]) => {
    setFavoriteQuestions(nextFavs);
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(nextFavs));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const isCurrentQuestionFavorite = Boolean(
    activeQuestion &&
      favoriteQuestions.some(
        (f) => f.questionData.question === activeQuestion.question
      )
  );

  const handleToggleFavoriteQuestion = useCallback(
    (q: QuestionData) => {
      const exists = favoriteQuestions.some(
        (f) => f.questionData.question === q.question
      );
      if (exists) {
        const next = favoriteQuestions.filter(
          (f) => f.questionData.question !== q.question
        );
        persistFavorites(next);
      } else {
        const newEntry: FavoriteQuestionEntry = {
          id: `fav-${Date.now()}`,
          savedAtISO: new Date().toISOString(),
          specialty: specialty || Specialty.DIGESTIVE_SURGERY,
          questionData: q,
        };
        persistFavorites([newEntry, ...favoriteQuestions]);
      }
    },
    [favoriteQuestions, specialty, persistFavorites]
  );

  const handleRemoveFavoriteById = useCallback(
    (id: string) => {
      persistFavorites(favoriteQuestions.filter((f) => f.id !== id));
    },
    [favoriteQuestions, persistFavorites]
  );

  const handleClearAllFavorites = useCallback(() => {
    persistFavorites([]);
  }, [persistFavorites]);

  const handlePracticeFavoritesInPizarra = useCallback(
    (favQuestions: QuestionData[], startIndex = 0) => {
      if (!favQuestions || favQuestions.length === 0) return;
      setQuestionsData(favQuestions);
      setCurrentQuestionIndex(
        Math.min(Math.max(0, startIndex), favQuestions.length - 1)
      );
      setSwipeDirection(1);
      setUserStates(createInitialUserStates(favQuestions, false));
      setSecondsElapsed(0);
      setIsTimerRunning(true);
      setHasSavedCurrentBlock(false);
      setIsMicroReviewDismissed(false);
      setActivePage('pizarra');
    },
    []
  );

  const handleRateFlashcard = useCallback(
    (id: string, rating: SrsRating) => {
      const next = favoriteQuestions.map((fav) => {
        if (fav.id !== id) return fav;
        const reps = (fav.srsRepetitions || 0) + 1;
        let nextDays = 0;
        if (rating === 'again') nextDays = 0;
        else if (rating === 'hard') nextDays = 1;
        else if (rating === 'good')
          nextDays = Math.max(3, (fav.srsIntervalDays || 1) * 2);
        else if (rating === 'easy')
          nextDays = Math.max(7, (fav.srsIntervalDays || 2) * 3);

        const nextReviewMs =
          nextDays === 0
            ? Date.now() + 10 * 60 * 1000
            : Date.now() + nextDays * 86400000;

        return {
          ...fav,
          srsIntervalDays: nextDays,
          srsRepetitions: reps,
          lastRating: rating,
          nextReviewISO: new Date(nextReviewMs).toISOString(),
        };
      });
      persistFavorites(next);
    },
    [favoriteQuestions, persistFavorites]
  );

  return (
    <div className="min-h-screen app-surface-bg text-slate-900 flex flex-col">
      {/* Top Bar: Coloca las opciones de Pizarra directamente al lado de Simula_MIR para liberar espacio vertical para la pregunta */}
      {!(activePage === 'pizarra' && isFocusMode) && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-pink-100 shadow-2xs">
          <div className="max-w-md mx-auto px-2.5 py-1.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setActivePage('inicio')}
                className="font-barbie logo-simula-mir text-base sm:text-lg text-pink-500 hover:text-pink-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Ir a la pantalla inicial"
              >
                Simula_MIR
              </button>

              {/* Si estamos en Pizarra, mostrar números de caso y cronómetro justo al lado de Simula_MIR */}
              {activePage === 'pizarra' && activeQuestion && (
                <>
                  <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar py-0.5">
                    {questionsData.map((q, idx) => {
                      const st = userStates[idx];
                      const isCurrent = idx === currentQuestionIndex;
                      let statusStyle =
                        'bg-slate-100 text-slate-700 hover:bg-pink-100/70';
                      if (st?.isRevealed) {
                        if (st.isSkipped || !st.selectedOption) {
                          statusStyle = 'bg-amber-200 text-amber-950';
                        } else if (st.selectedOption === q.correctAnswerKey) {
                          statusStyle = 'bg-emerald-200 text-emerald-950';
                        } else {
                          statusStyle = 'bg-rose-200 text-rose-950';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => navigateToQuestion(idx)}
                          title={`Ir al Caso ${idx + 1}`}
                          className={`w-5 h-5 rounded-md font-mono text-[10px] font-bold transition-all cursor-pointer shrink-0 ${statusStyle} ${
                            isCurrent
                              ? 'ring-2 ring-pink-400 scale-105 shadow-2xs'
                              : ''
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {/* Cronómetro ultra-compacto al lado de Simula_MIR */}
                  <div
                    className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg border text-[10px] font-mono tabular-nums shrink-0 ${
                      isBlockCompleted
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-950'
                        : 'bg-pink-50 border-pink-200 text-pink-950'
                    }`}
                    title={`Tiempo del bloque · Netas: ${formattedNetScore}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!isBlockCompleted) {
                          setIsTimerRunning((prev) => !prev);
                        }
                      }}
                      className="flex items-center gap-0.5 font-bold cursor-pointer"
                      title={
                        isBlockCompleted
                          ? 'Bloque completado'
                          : isTimerRunning
                          ? 'Toca para pausar'
                          : 'Toca para reanudar'
                      }
                    >
                      {isBlockCompleted ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                      ) : isTimerRunning ? (
                        <Clock className="w-3 h-3 text-pink-600 shrink-0" />
                      ) : (
                        <Play className="w-3 h-3 text-amber-700 shrink-0" />
                      )}
                      <span>{formatTimerDisplay(secondsElapsed)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetStatsForCurrentBlock}
                      className="p-0.5 rounded hover:bg-pink-200/60 text-pink-700 cursor-pointer"
                      title="Reiniciar tiempo y respuestas"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Opciones de Pizarra y Recordatorio Diario al lado derecho de Simula_MIR */}
            <div className="flex items-center gap-1 shrink-0">
              {activePage === 'pizarra' && activeQuestion && (
                <>
                  <span
                    className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-pink-50 border border-pink-100 font-mono text-[10px] font-bold text-pink-950"
                    title="Netas actuales del bloque"
                  >
                    {formattedNetScore}n
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setSmartLearningEnabled((prev) => {
                        const next = !prev;
                        if (next) setIsMicroReviewDismissed(false);
                        return next;
                      });
                    }}
                    className={`w-6 h-6 rounded-lg border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
                      smartLearningEnabled
                        ? 'bg-pink-100 border-pink-300 text-pink-950'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                    title={`Smart Learning (${
                      smartLearningEnabled ? 'Activo' : 'Inactivo'
                    }): Micro-Review al completar bloque`}
                  >
                    <Brain className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoDissect((prev) => !prev)}
                    className={`w-6 h-6 rounded-lg border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
                      autoDissect
                        ? 'bg-violet-100 border-violet-300 text-violet-950'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                    title={`Auto-disección (${
                      autoDissect ? 'Activa' : 'Inactiva'
                    }) al responder`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setShowQuickCreatorInPizarra((prev) => !prev)
                    }
                    className={`w-6 h-6 rounded-lg border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
                      showQuickCreatorInPizarra
                        ? 'bg-pink-200 border-pink-400 text-pink-950'
                        : 'border-pink-100 bg-pink-50/60 hover:bg-pink-100 text-pink-900'
                    }`}
                    title="Configurador rápido de casos"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {/* Botón de Recordatorio Diario (Campana con estado del bloque MIR del día) */}
              <button
                type="button"
                onClick={() =>
                  setShowDailyReminderBanner((prev) => !prev)
                }
                title={
                  isDailyGoalMet
                    ? `Bloque MIR del día completado · Racha: ${streakDays} día(s)`
                    : `Recordatorio diario (${dailyReminder.reminderTime}) · Pendiente completar tu bloque MIR de hoy`
                }
                className={`relative w-6 h-6 rounded-lg border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                  showDailyReminderBanner
                    ? 'bg-amber-200 border-amber-400 text-amber-950'
                    : isDailyGoalMet
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                }`}
              >
                {isDailyGoalMet ? (
                  <Bell className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <BellRing className="w-3.5 h-3.5 text-amber-700" />
                )}
                {!isDailyGoalMet && dailyReminder.enabled && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500 border border-white animate-pulse" />
                )}
              </button>

              {activePage === 'inicio' ? (
                <button
                  type="button"
                  onClick={() => setActivePage('pizarra')}
                  className="px-2 py-1 rounded-xl bg-pink-100 hover:bg-pink-200 border border-pink-200 text-pink-950 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  Pizarra →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActivePage('inicio')}
                  className="px-2 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-900 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Volver al menú inicial"
                >
                  <LayoutGrid className="w-3 h-3 text-pink-600" />
                  <span className="hidden xs:inline">Inicio</span>
                </button>
              )}
            </div>
          </div>

          {/* Tira de progreso ultra-fina integrada en el borde inferior del header en Pizarra */}
          {activePage === 'pizarra' && activeQuestion && (
            <div className="max-w-md mx-auto flex h-1 bg-pink-50 overflow-hidden">
              {questionsData.map((q, idx) => {
                const st = userStates[idx];
                let segColor = 'bg-pink-100/60';
                if (st?.isRevealed) {
                  if (st.isSkipped || !st.selectedOption) {
                    segColor = 'bg-amber-300';
                  } else if (st.selectedOption === q.correctAnswerKey) {
                    segColor = 'bg-emerald-400';
                  } else {
                    segColor = 'bg-rose-400';
                  }
                } else if (idx === currentQuestionIndex) {
                  segColor = 'bg-pink-300';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => navigateToQuestion(idx)}
                    className={`h-full flex-1 border-r border-white last:border-r-0 transition-colors cursor-pointer ${segColor}`}
                    title={`Caso ${idx + 1}`}
                  />
                );
              })}
            </div>
          )}
        </header>
      )}

      {/* Contenedor calibrado al tamaño de pantalla de teléfono (max-w-md) */}
      <main className="flex-1 w-full max-w-md mx-auto px-2.5 py-2 space-y-2">
        {isDemoMode && !isFocusMode && (
          <p
            role="note"
            className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] leading-snug text-sky-950"
          >
            {DEMO_DISCLAIMER}
          </p>
        )}
        {/* NOTIFICACIÓN EN PANTALLA: RECORDATORIO DIARIO 'BLOQUE MIR DEL DÍA' */}
        <AnimatePresence>
          {showDailyReminderBanner && !isFocusMode && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className={`rounded-2xl border-2 p-3 shadow-md space-y-2 font-ui ${
                isDailyGoalMet
                  ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/90 border-emerald-300 text-emerald-950'
                  : 'bg-gradient-to-r from-amber-50 via-pink-50 to-rose-100/90 border-amber-300 text-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                      isDailyGoalMet
                        ? 'bg-emerald-200/90 border-emerald-400 text-emerald-900'
                        : 'bg-amber-200/90 border-amber-400 text-amber-950'
                    }`}
                  >
                    {isDailyGoalMet ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                    ) : (
                      <BellRing className="w-4 h-4 text-amber-900" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold tracking-tight text-slate-900">
                        {isDailyGoalMet
                          ? '¡Bloque MIR del Día Completado!'
                          : 'Recordatorio Diario · Tu Bloque MIR de Hoy'}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/90 border border-amber-300 text-[10px] font-bold text-amber-950">
                        <Flame className="w-3 h-3 text-orange-500 fill-orange-400" />
                        Racha: {streakDays} {streakDays === 1 ? 'día' : 'días'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-700 leading-snug font-elegant">
                      {isDailyGoalMet
                        ? `Has completado ${blocksCompletedToday}/${dailyReminder.dailyGoalBlocks} bloque(s) hoy. ¡Excelente constancia para el examen MIR!`
                        : `Aún tienes pendiente tu bloque MIR de hoy (${completedCount}/${totalQuestions} casos resueltos). Completar 1 bloque diario consolida tu memoria diagnóstica.`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDismissReminderForToday}
                  title="Cerrar recordatorio por hoy"
                  className="p-1 rounded-lg hover:bg-white/70 text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-amber-200/60">
                <div className="flex items-center gap-1.5">
                  {activePage !== 'pizarra' && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivePage('pizarra');
                        setIsTimerRunning(true);
                        setShowDailyReminderBanner(false);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-pink-200 hover:bg-pink-300 border border-pink-300 text-pink-950 text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      Resolver Bloque Ahora →
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowReminderSettings((prev) => !prev)}
                    className="px-2 py-1 rounded-xl bg-white/85 hover:bg-white border border-amber-300 text-[10px] font-bold text-amber-950 flex items-center gap-1 cursor-pointer"
                  >
                    <Clock className="w-3 h-3 text-amber-700" />
                    <span>
                      Aviso: {dailyReminder.reminderTime}{' '}
                      {dailyReminder.enabled ? '· ON' : '· OFF'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleDismissReminderForToday}
                  className="text-[10px] font-semibold text-slate-600 hover:text-slate-900 px-1.5 py-0.5 cursor-pointer"
                >
                  Posponer por hoy
                </button>
              </div>

              {showReminderSettings && (
                <div className="p-2.5 rounded-xl bg-white/95 border border-amber-200 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dailyReminder.enabled}
                        onChange={(e) =>
                          persistDailyReminder({
                            ...dailyReminder,
                            enabled: e.target.checked,
                            dismissedDate: '',
                          })
                        }
                        className="rounded border-amber-300 text-pink-600"
                      />
                      <span>Activar notificación diaria en pantalla</span>
                    </label>

                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500">Hora:</span>
                      <input
                        type="time"
                        value={dailyReminder.reminderTime}
                        onChange={(e) =>
                          persistDailyReminder({
                            ...dailyReminder,
                            reminderTime: e.target.value || '20:00',
                            dismissedDate: '',
                          })
                        }
                        className="px-1.5 py-0.5 rounded-lg border border-pink-200 bg-pink-50/60 font-mono text-[11px] font-bold text-pink-950"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500">
                        Horarios rápidos:
                      </span>
                      {['09:00', '16:00', '20:00', '22:00'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            persistDailyReminder({
                              ...dailyReminder,
                              enabled: true,
                              reminderTime: preset,
                              dismissedDate: '',
                            })
                          }
                          className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold border cursor-pointer ${
                            dailyReminder.reminderTime === preset
                              ? 'bg-pink-200 border-pink-400 text-pink-950'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-pink-50'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500">
                        Meta diaria:
                      </span>
                      {[1, 2, 3].map((goal) => (
                        <button
                          key={goal}
                          type="button"
                          onClick={() =>
                            persistDailyReminder({
                              ...dailyReminder,
                              dailyGoalBlocks: goal,
                            })
                          }
                          className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold border cursor-pointer ${
                            dailyReminder.dailyGoalBlocks === goal
                              ? 'bg-amber-200 border-amber-400 text-amber-950'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {goal}b
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div
            role="alert"
            className="bg-rose-100 border border-rose-200 text-rose-950 px-3 py-2 rounded-xl flex items-start gap-2 text-xs"
          >
            <AlertCircle className="w-4 h-4 text-rose-700 mt-0.5 shrink-0" />
            <div className="flex-1">
              <strong className="font-bold">Error: </strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* PRIMERA PANTALLA: MENÚ DE INICIO CON OPCIONES EN RECUADROS INDEPENDIENTES Y SELECTOR DE COLOR */}
        {activePage === 'inicio' && (
          <section className="space-y-3 font-elegant">
            {/* Selector de Tema de Color en la Pantalla Principal */}
            <div className="p-2.5 rounded-2xl bg-white/90 border border-pink-200 shadow-2xs flex flex-wrap items-center justify-between gap-2 font-ui">
              <div className="flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-pink-600 shrink-0" />
                <span className="text-xs font-bold text-pink-950">
                  Color del tema:
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {COLOR_THEME_OPTIONS.map((themeOpt) => {
                  const isSelected = colorTheme === themeOpt.id;
                  return (
                    <button
                      key={themeOpt.id}
                      type="button"
                      onClick={() => setColorTheme(themeOpt.id)}
                      aria-pressed={isSelected}
                      className={`px-2 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-pink-100 border-pink-400 text-pink-950 ring-2 ring-pink-300 shadow-2xs scale-[1.02]'
                          : 'bg-white hover:bg-pink-50/70 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full border-2 shrink-0 ${themeOpt.swatchClass}`}
                      />
                      <span>{themeOpt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tarjeta Principal: Entrar directo a la Pizarra */}
            <button
              type="button"
              onClick={() => setActivePage('pizarra')}
              className="w-full text-left p-4 rounded-2xl bg-gradient-to-br from-pink-100 via-pink-50 to-pink-200/70 border-2 border-pink-200 shadow-xs hover:shadow-md transition-all cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-white/90 border border-pink-200 text-[10px] font-bold text-pink-900 font-ui uppercase tracking-wide">
                  Bloque Activo · {completedCount}/{totalQuestions} resueltos
                </span>
                <span className="font-mono text-xs font-bold text-pink-950 bg-white/80 px-2 py-0.5 rounded-lg border border-pink-200">
                  {formattedNetScore} netas
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <h1 className="text-base sm:text-lg font-bold text-pink-950">
                    Entrar a la Pizarra MIR
                  </h1>
                  <p className="text-xs text-pink-900/80">
                    Resolver casos y diseccionar sin distractores en pantalla
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-white/90 border border-pink-200 flex items-center justify-center shrink-0 shadow-2xs">
                  <Stethoscope className="w-5 h-5 text-pink-600" />
                </div>
              </div>
            </button>

            {/* Panel Configurador 'Bloque Inteligente' para inicio rápido de sesión */}
            <SmartBlockPanel
              onStartSmartBlock={handleStartSmartBlock}
              isLoading={isLoading}
            />

            {/* Cuadrícula de recuadros independientes en tonos pastel estilo Canva */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActivePage('creador')}
                className="p-3.5 rounded-2xl bg-sky-100/85 hover:bg-sky-200/80 border-2 border-sky-200 text-left transition-all shadow-2xs hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-white/90 border border-sky-200 flex items-center justify-center">
                  <PlusCircle className="w-5 h-5 text-sky-700" />
                </div>
                <div>
                  <div className="text-xs font-bold text-sky-950 font-ui">
                    Crear Casos
                  </div>
                  <div className="text-[11px] text-sky-900/75">
                    Especialidad y enfoque
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('netas')}
                className="p-3.5 rounded-2xl bg-emerald-100/85 hover:bg-emerald-200/80 border-2 border-emerald-200 text-left transition-all shadow-2xs hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-white/90 border border-emerald-200 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-950 font-ui">
                    Netas y Analizador
                  </div>
                  <div className="text-[11px] text-emerald-900/75">
                    Evolución D3 ({formattedNetScore} pts)
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('favoritos')}
                className="p-3.5 rounded-2xl bg-rose-100/85 hover:bg-rose-200/80 border-2 border-rose-200 text-left transition-all shadow-2xs hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-white/90 border border-rose-200 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-rose-600 fill-rose-200" />
                </div>
                <div>
                  <div className="text-xs font-bold text-rose-950 font-ui">
                    Favoritos
                  </div>
                  <div className="text-[11px] text-rose-900/75">
                    {favoriteQuestions.length} casos guardados
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('flashcards')}
                className="p-3.5 rounded-2xl bg-violet-100/85 hover:bg-violet-200/80 border-2 border-violet-200 text-left transition-all shadow-2xs hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-white/90 border border-violet-200 flex items-center justify-center">
                  <Layers className="w-5 h-5 text-violet-700" />
                </div>
                <div>
                  <div className="text-xs font-bold text-violet-950 font-ui">
                    Flashcards SRS
                  </div>
                  <div className="text-[11px] text-violet-900/75">
                    Repetición espaciada
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('historial')}
                className="p-3.5 rounded-2xl bg-amber-100/85 hover:bg-amber-200/80 border-2 border-amber-200 text-left transition-all shadow-2xs hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-white/90 border border-amber-200 flex items-center justify-center">
                  <History className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-950 font-ui">
                    Historial
                  </div>
                  <div className="text-[11px] text-amber-900/75">
                    {blockHistory.length} bloques registrados
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActivePage('metodo')}
                className="p-3.5 rounded-2xl bg-pink-100/85 hover:bg-pink-200/80 border-2 border-pink-200 text-left transition-all shadow-2xs hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-white/90 border border-pink-200 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-pink-700" />
                </div>
                <div>
                  <div className="text-xs font-bold text-pink-950 font-ui">
                    Guía del Método
                  </div>
                  <div className="text-[11px] text-pink-900/75">
                    Disección en 4 pasos
                  </div>
                </div>
              </button>
            </div>
          </section>
        )}

        {/* PÁGINA 1: CREADOR DE PREGUNTAS */}
        {activePage === 'creador' && (
          <section className="bg-white p-3.5 rounded-2xl border border-pink-100 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-pink-50 pb-2">
              <h1 className="text-sm font-bold text-slate-800 font-elegant">
                Creador Rápido de Casos MIR
              </h1>
              <button
                type="button"
                onClick={() => setActivePage('pizarra')}
                className="text-xs font-bold text-pink-700 hover:text-pink-900 cursor-pointer"
              >
                Ir a Pizarra →
              </button>
            </div>

            <SpecialtySelector
              selectedSpecialty={specialty}
              onSelectSpecialty={(s) => {
                setSpecialty(s);
                setError(null);
              }}
            />

            <QuantitySelector
              selectedQuantity={quantity}
              onSelectQuantity={setQuantity}
            />

            <DifficultySelector
              selectedDifficulty={difficulty}
              onSelectDifficulty={setDifficulty}
              selectedFocus={focusFilter}
              onSelectFocus={setFocusFilter}
            />

            <div className="pt-2 flex flex-col gap-2.5 border-t border-pink-50">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none font-elegant">
                <input
                  type="checkbox"
                  checked={autoDissect}
                  onChange={(e) => setAutoDissect(e.target.checked)}
                  className="rounded border-pink-300 text-pink-600 focus:ring-pink-400"
                />
                <span>
                  Auto-abrir disección quirúrgica al responder
                </span>
              </label>

              <button
                type="button"
                onClick={handleGenerateQuestions}
                disabled={isLoading || !specialty || !quantity}
                className="w-full bg-pink-200/90 hover:bg-pink-300/90 disabled:bg-slate-200 text-pink-950 font-bold text-xs py-2.5 px-4 rounded-xl border border-pink-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generando en Pizarra...
                  </>
                ) : (
                  <>
                    <Stethoscope className="w-4 h-4" />
                    Generar e Ir a la Pizarra
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* PÁGINA 2: PIZARRA DE DISECCIÓN (SIN TARJETA SUPERIOR REDUNDANTE; CONTROLES INTEGRADOS AL LADO DE SIMULA_MIR) */}
        {activePage === 'pizarra' && activeQuestion && (
          <section className="space-y-2">
            {/* Panel Micro-Review generado automáticamente por Smart Learning al completar todas las preguntas */}
            <AnimatePresence>
              {isBlockCompleted &&
                smartLearningEnabled &&
                !isMicroReviewDismissed && (
                  <MicroReviewPanel
                    questions={questionsData}
                    userStates={userStates}
                    specialty={specialty}
                    favoriteQuestionTexts={favoriteQuestions.map(
                      (f) => f.questionData.question
                    )}
                    onToggleFavoriteQuestion={handleToggleFavoriteQuestion}
                    onJumpToQuestion={(qIdx) => navigateToQuestion(qIdx)}
                    onClose={() => setIsMicroReviewDismissed(true)}
                  />
                )}
            </AnimatePresence>

            {isBlockCompleted &&
              smartLearningEnabled &&
              isMicroReviewDismissed && (
                <button
                  type="button"
                  onClick={() => setIsMicroReviewDismissed(false)}
                  className="w-full py-1.5 px-3 rounded-xl bg-pink-100/90 hover:bg-pink-200/80 border border-pink-200 text-pink-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Brain className="w-3.5 h-3.5 text-pink-700" />
                  Abrir Micro-Review Smart Learning del Bloque
                </button>
              )}

            {!isFocusMode && showQuickCreatorInPizarra && (
              <div className="bg-white p-3 rounded-2xl border border-pink-200 shadow-md space-y-2.5">
                <SpecialtySelector
                  selectedSpecialty={specialty}
                  onSelectSpecialty={setSpecialty}
                />
                <div className="flex items-end justify-between gap-2">
                  <QuantitySelector
                    selectedQuantity={quantity}
                    onSelectQuantity={setQuantity}
                  />
                  <button
                    type="button"
                    onClick={handleGenerateQuestions}
                    disabled={isLoading || !specialty || !quantity}
                    className="bg-pink-200 hover:bg-pink-300 disabled:bg-slate-200 text-pink-950 font-bold text-xs py-2 px-3.5 rounded-xl border border-pink-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generando...
                      </>
                    ) : (
                      <>
                        <Stethoscope className="w-3.5 h-3.5" />
                        Generar
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Transición Lateral Gestual (Swipe Izquierda/Derecha entre Preguntas) */}
            <div className="overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentQuestionIndex}
                  initial={{
                    opacity: 0,
                    x: swipeDirection > 0 ? 52 : -52,
                  }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{
                    opacity: 0,
                    x: swipeDirection > 0 ? -52 : 52,
                  }}
                  transition={{
                    duration: 0.18,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <QuestionDisplay
                    data={activeQuestion}
                    questionNumber={currentQuestionIndex + 1}
                    totalQuestions={questionsData.length}
                    userState={activeUserState}
                    autoDissect={autoDissect}
                    isMobileCompact={true}
                    onSelectOption={(optKey) =>
                      handleSelectOption(currentQuestionIndex, optKey)
                    }
                    onLeaveBlank={() => handleLeaveBlank(currentQuestionIndex)}
                    onToggleStrikeOption={(optKey) =>
                      handleToggleStrikeOption(currentQuestionIndex, optKey)
                    }
                    onToggleReveal={() =>
                      handleToggleReveal(currentQuestionIndex)
                    }
                    onUpdateQuickNote={(noteText) =>
                      handleUpdateQuickNote(currentQuestionIndex, noteText)
                    }
                    onSwipeNext={handleSwipeNext}
                    onSwipePrev={handleSwipePrev}
                    onJumpToQuestion={(idx) => navigateToQuestion(idx)}
                    questionStatuses={questionsData.map((q, idx) => {
                      const st = userStates[idx];
                      if (!st?.isRevealed) return 'unanswered';
                      if (st.isSkipped || !st.selectedOption) return 'skipped';
                      return st.selectedOption === q.correctAnswerKey
                        ? 'correct'
                        : 'incorrect';
                    })}
                    hasNext={currentQuestionIndex < questionsData.length - 1}
                    hasPrev={currentQuestionIndex > 0}
                    isFavorite={isCurrentQuestionFavorite}
                    onToggleFavorite={() =>
                      handleToggleFavoriteQuestion(activeQuestion)
                    }
                    isFocusMode={isFocusMode}
                    onToggleFocusMode={() => setIsFocusMode((prev) => !prev)}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* PÁGINA 3: NETAS Y EXPORTACIÓN */}
        {activePage === 'netas' && (
          <section className="space-y-3">
            <SimulationStatsBar
              questions={questionsData}
              userStates={userStates}
              secondsElapsed={secondsElapsed}
              isTimerRunning={isTimerRunning}
              isBlockCompleted={isBlockCompleted}
              onToggleTimer={() => setIsTimerRunning((prev) => !prev)}
              onResetStats={handleResetStatsForCurrentBlock}
            />

            {/* Analizador de Rendimiento con D3 */}
            <PerformanceAnalyzerD3
              history={blockHistory}
              currentSpecialty={specialty}
              currentNetScore={netScore}
              currentTotalQuestions={totalQuestions}
              currentCompletedCount={completedCount}
              onPracticeSpecialty={(specName) => {
                const matched = Object.values(Specialty).find(
                  (s) => s === specName
                );
                if (matched) {
                  setSpecialty(matched);
                }
                setActivePage('creador');
              }}
            />

            <div className="bg-white border border-pink-100 rounded-2xl p-3.5 flex flex-col gap-2.5">
              <div className="text-xs text-slate-600 font-elegant">
                Exportar el bloque actual ({questionsData.length} casos) o
                guardar su nota neta en tu historial:
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {completedCount > 0 && !hasSavedCurrentBlock && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveCurrentBlockToHistory();
                      setActivePage('historial');
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border border-pink-300 bg-pink-100 hover:bg-pink-200 text-pink-950 flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    Guardar en Historial
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar Texto
                    </>
                  )}
                </button>

                <a
                  href={getGmailComposeUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-200/80 hover:bg-sky-300/80 border border-sky-300 text-sky-950 flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Enviar a Gmail
                </a>

                <button
                  type="button"
                  onClick={handleResetStatsForCurrentBlock}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-950 flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar
                </button>
              </div>
            </div>
          </section>
        )}

        {/* PÁGINA 4: PREGUNTAS FAVORITAS */}
        {activePage === 'favoritos' && (
          <FavoritesView
            favorites={favoriteQuestions}
            onRemoveFavorite={handleRemoveFavoriteById}
            onClearAllFavorites={handleClearAllFavorites}
            onPracticeQuestionsInPizarra={handlePracticeFavoritesInPizarra}
            onOpenFlashcards={() => setActivePage('flashcards')}
          />
        )}

        {/* PÁGINA 5: MAZO DE FLASHCARDS (REPETICIÓN ESPACIADA) */}
        {activePage === 'flashcards' && (
          <FlashcardView
            favorites={favoriteQuestions}
            onRateCard={handleRateFlashcard}
            onPracticeInPizarra={handlePracticeFavoritesInPizarra}
            onGoToPizarra={() => setActivePage('pizarra')}
          />
        )}

        {/* PÁGINA 5: HISTORIAL DE BLOQUES COMPLETADOS */}
        {activePage === 'historial' && (
          <HistoryView
            history={blockHistory}
            onClearHistory={handleClearHistory}
            onDeleteEntry={handleDeleteHistoryEntry}
            onSaveCurrentBlock={handleSaveCurrentBlockToHistory}
            canSaveCurrentBlock={completedCount > 0 && !hasSavedCurrentBlock}
          />
        )}

        {/* PÁGINA 5: GUÍA DEL MÉTODO QUIRÚRGICO */}
        {activePage === 'metodo' && (
          <section className="bg-white border border-pink-100 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-pink-950 font-elegant">
              Guía Rápida de Disección en Pantalla Móvil
            </h2>

            <div className="grid grid-cols-1 gap-2.5 text-xs font-elegant">
              <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200 space-y-0.5">
                <div className="font-bold text-sky-950">
                  1. Enfoque (Oculta las claves automáticamente)
                </div>
                <p className="text-slate-700 leading-snug">
                  Al abrir la disección se ocultan las 4 opciones de arriba y
                  queda solo la pregunta y la respuesta para que todo quepa en
                  la pantalla del teléfono sin solaparse.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-0.5">
                <div className="font-bold text-emerald-950">
                  2. Orienta (Pistas en Pastel)
                </div>
                <p className="text-slate-700 leading-snug">
                  Muestra el caso clínico con las pistas subrayadas en tonos
                  pastel para tocarlas y ver por qué orientan al diagnóstico.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 space-y-0.5">
                <div className="font-bold text-rose-950">
                  3. Distractores, Algoritmo e Historial
                </div>
                <p className="text-slate-700 leading-snug">
                  Usa los 4 recuadros independientes inferiores estilo Canva
                  para cambiar de pestaña sin duplicar iconos arriba. Al
                  completar un bloque, tu tiempo y netas se guardan en{' '}
                  <strong>Historial</strong>.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default App;
