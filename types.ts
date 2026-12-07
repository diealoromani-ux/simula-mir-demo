export interface QuestionOption {
  key: string;
  text: string;
}

export type ClueCategory =
  | 'demografia_contexto'
  | 'pivote_diagnostico'
  | 'dato_excluyente'
  | 'ruido_distractor';

export interface ClinicalClue {
  quote: string;
  category: ClueCategory;
  significance: string;
}

export interface OptionSurgicalBreakdown {
  key: string;
  isCorrect: boolean;
  distractorRole: string;
  tacticalAnalysis: string;
}

export interface SurgicalAnalysis {
  questionType: string;
  whatItSays: string;
  whatItSeeks: string;
  howToApproach: string;
  clinicalClues: ClinicalClue[];
  optionBreakdowns: OptionSurgicalBreakdown[];
  decisionAlgorithm: string[];
  mirPearl: string;
}

export interface QuestionData {
  vignette: string;
  question: string;
  options: QuestionOption[];
  correctAnswerKey: string;
  explanation: string;
  surgicalAnalysis: SurgicalAnalysis;
}

export enum Specialty {
  INTERNAL_MEDICINE = "Medicina Interna e Infecciosas",
  CARDIOLOGY = "Cardiología y Neumología",
  DIGESTIVE_SURGERY = "Aparato Digestivo y Cirugía General",
  PEDIATRICS = "Pediatría",
  GYNECOLOGY = "Ginecología y Obstetricia",
  NEUROLOGY = "Neurología y Neurocirugía",
  PSYCHIATRY = "Psiquiatría",
  FAMILY_MEDICINE = "Medicina de Familia y Urgencias",
}

export enum Difficulty {
  TRAINING = "Entrenamiento MIR Estándar",
  ADVANCED = "Casos Complejos y Atípicos",
  RANDOM = "Bloque Mixto Calibrado",
}

export enum QuestionFocusFilter {
  ALL = "Todos los enfoques MIR",
  DIAGNOSIS = "Diagnóstico más probable",
  MANAGEMENT = "Actitud terapéutica / Siguiente paso",
  DIAGNOSTIC_TEST = "Prueba diagnóstica de elección",
  PATHOPHYSIOLOGY = "Mecanismo / Pregunta negativa (FALSA)",
}

export interface UserQuestionState {
  selectedOption: string | null;
  isSkipped: boolean;
  isRevealed: boolean;
  struckOptions: string[];
  quickNote?: string;
}

export interface BlockHistoryEntry {
  id: string;
  dateISO: string;
  specialty: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  secondsElapsed: number;
  netScore: number;
}

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface FavoriteQuestionEntry {
  id: string;
  savedAtISO: string;
  specialty: string;
  questionData: QuestionData;
  srsIntervalDays?: number;
  srsRepetitions?: number;
  nextReviewISO?: string;
  lastRating?: SrsRating;
}

export interface OptionDiscardAnalysis {
  optionKey: string;
  discardReason: string;
  whenWouldItBeCorrect: string;
  clinicalTrap: string;
  keyPivot: string;
}

export interface ClinicalTutorResponse {
  tutorSummary: string;
  coreRationale: string;
  keyCheckpoints: string[];
  clinicalRecommendation: string;
}

export interface ClinicalMnemonicResponse {
  rule: string;
  mnemonicBreakdown: string[];
  explanation: string;
  retentionHook: string;
}

export interface DiffComparisonPoint {
  criterion: string;
  optionA: string;
  optionB: string;
}

export interface DiffDiagResponse {
  differentiatingFeature: string;
  comparisonPoints: DiffComparisonPoint[];
  verdictInThisCase: string;
}

export interface TutorConsultationEntry {
  id: string;
  questionNumber: number;
  questionLeadIn: string;
  doubt: string;
  response: ClinicalTutorResponse;
  timestamp: string;
  dateISO: string;
}