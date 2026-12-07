import {
  QuestionData,
  Specialty,
  Difficulty,
  QuestionFocusFilter,
} from '../types';
import {
  getCuratedMirQuestions,
  getCuratedMultiSpecialtyMirQuestions,
} from '../serverMirBank';
import { isDemoMode } from '../demoMode';
import {
  getDemoMultiSpecialtyQuestions,
  getDemoQuestions,
} from '../data/demoQuestionBank';
import {
  demoDifferential,
  demoMnemonic,
  demoOptionDiscard,
  demoTutor,
} from '../data/demoAiMocks';

export const generateStep2Questions = async (
  specialty: Specialty,
  quantity: number,
  difficulty: Difficulty,
  focusFilter: QuestionFocusFilter = QuestionFocusFilter.ALL
): Promise<QuestionData[]> => {
  if (isDemoMode) {
    return getDemoQuestions(specialty, quantity);
  }

  try {
    const response = await fetch('/api/questions/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        specialty,
        quantity,
        difficulty,
        focusFilter,
      }),
    });

    const data = await response.json().catch(() => null);

    if (response.ok && data && Array.isArray(data.questions) && data.questions.length > 0) {
      return data.questions as QuestionData[];
    }
  } catch {
    // Fallback to curated MIR specialty bank if network/server is unreachable
  }

  return getCuratedMirQuestions(specialty, quantity);
};

export const generateSmartBlockQuestions = async (
  specialties: Specialty[],
  quantity: number,
  difficulty: Difficulty,
  focusFilter: QuestionFocusFilter = QuestionFocusFilter.ALL
): Promise<QuestionData[]> => {
  const safeSpecialties =
    specialties && specialties.length > 0
      ? specialties
      : [Specialty.DIGESTIVE_SURGERY];

  if (isDemoMode) {
    return getDemoMultiSpecialtyQuestions(safeSpecialties, quantity);
  }

  if (safeSpecialties.length === 1) {
    return generateStep2Questions(
      safeSpecialties[0],
      quantity,
      difficulty,
      focusFilter
    );
  }

  try {
    const combinedLabel = safeSpecialties.join(' + ');
    const response = await fetch('/api/questions/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        specialty: combinedLabel,
        quantity,
        difficulty,
        focusFilter,
      }),
    });

    const data = await response.json().catch(() => null);

    if (
      response.ok &&
      data &&
      Array.isArray(data.questions) &&
      data.questions.length > 0
    ) {
      return data.questions as QuestionData[];
    }
  } catch {
    // Use multi-specialty interleaved MIR bank below
  }

  return getCuratedMultiSpecialtyMirQuestions(safeSpecialties, quantity);
};

export const explainOptionDiscard = async (params: {
  vignette: string;
  leadIn: string;
  optionKey: string;
  optionText: string;
  correctKey: string;
  correctText: string;
  specialty?: string;
}) => {
  if (isDemoMode) {
    return demoOptionDiscard(params.optionKey);
  }

  try {
    const res = await fetch('/api/ai/option-discard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch {
    // Handled by fallback return below
  }

  return {
    optionKey: params.optionKey,
    discardReason: `La opción ${params.optionKey} no es la conducta prioritaria en esta fase de la presentación clínica.`,
    whenWouldItBeCorrect: `Sería la opción de elección si el cuadro estuviese controlado o en una fase de seguimiento ambulatorio.`,
    clinicalTrap: 'Distractor que adelanta un paso terapéutico o ignora un signo de gravedad.',
    keyPivot: 'Examina la estabilidad hemodinámica y la analítica en la viñeta.',
  };
};

export const askClinicalTutor = async (params: {
  vignette: string;
  leadIn: string;
  correctAnswerKey: string;
  explanation: string;
  userDoubt?: string;
}) => {
  if (isDemoMode) {
    return demoTutor(params.explanation);
  }

  try {
    const res = await fetch('/api/ai/tutor-explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch {
    // Handled by fallback
  }

  return {
    tutorSummary: 'El tribunal evalúa el reconocimiento del patrón sindrómico prioritario y su manejo inmediato.',
    coreRationale: params.explanation || 'Se aplica la pauta de las guías clínicas oficiales para este escalón.',
    keyCheckpoints: [
      'Identificar el dato pivote que define el diagnóstico antes de mirar las opciones.',
      'Comprobar siempre la presencia de criterios de gravedad o inestabilidad.',
      'Descartar distractores con afirmaciones tajantes o cronología invertida.',
    ],
    clinicalRecommendation: 'Anota este caso en tus tarjetas de repaso espaciado para consolidar la técnica de examen.',
  };
};

export const generateClinicalMnemonic = async (params: {
  topic: string;
  clinicalConcept: string;
  question: string;
  correctAnswerText: string;
  mirPearl: string;
}) => {
  if (isDemoMode) {
    return demoMnemonic();
  }

  try {
    const res = await fetch('/api/ai/mnemonic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch {
    // Handled by fallback
  }

  return {
    rule: 'REGLA MNEMOTÉCNICA MIR',
    mnemonicBreakdown: [
      '1. Síntoma rector = Sospecha sindrómica',
      '2. Prueba de despistaje rápida = Confirmación inicial',
      '3. Escalón de oro = Tratamiento prioritario',
    ],
    explanation: 'Asocia el cuadro clínico al escalón terapéutico recomendado en las guías.',
    retentionHook: 'Cuando veas este hallazgo clave, descarta la actitud diferida y ve al escalón de elección.',
  };
};

export const compareDifferentialDiagnosis = async (params: {
  vignette: string;
  optionA: { key: string; text: string };
  optionB: { key: string; text: string };
}) => {
  if (isDemoMode) {
    return demoDifferential(params.optionA.text, params.optionB.text);
  }

  try {
    const res = await fetch('/api/ai/diff-diag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch {
    // Handled by fallback
  }

  return {
    differentiatingFeature: 'Gravedad clínica e indicación de urgencia vs manejo electivo',
    comparisonPoints: [
      {
        criterion: 'Momento de aplicación',
        optionA: params.optionA.text.slice(0, 40) + '...',
        optionB: params.optionB.text.slice(0, 40) + '...',
      },
      {
        criterion: 'Criterio discriminante',
        optionA: 'Indicado de forma electiva o si no hay shock/sepsis.',
        optionB: 'Indicado de urgencia inmediata para control del foco.',
      },
    ],
    verdictInThisCase: 'Los datos del caso inclinan la balanza de forma concluyente hacia la opción correcta.',
  };
};

export const generateTopicQuestions = async (
  topic: string,
  quantity: number,
  difficulty: Difficulty
): Promise<QuestionData[]> => {
  if (isDemoMode) {
    return getDemoQuestions(Specialty.INTERNAL_MEDICINE, quantity);
  }

  try {
    const res = await fetch('/api/questions/generate-topic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, quantity, difficulty }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data && Array.isArray(data.questions) && data.questions.length > 0) {
      return data.questions as QuestionData[];
    }
  } catch {
    // Fallback to bank
  }

  return getCuratedMirQuestions(Specialty.INTERNAL_MEDICINE, quantity);
};



export const SAMPLE_MIR_QUESTIONS: QuestionData[] = getDemoQuestions(
  Specialty.DIGESTIVE_SURGERY,
  3
);
