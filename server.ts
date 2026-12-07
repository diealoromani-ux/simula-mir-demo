import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  getCuratedMirQuestions,
  getCuratedMultiSpecialtyMirQuestions,
} from './serverMirBank.js';
import {
  getDemoMultiSpecialtyQuestions,
  getDemoQuestions,
} from './data/demoQuestionBank.js';
import {
  demoDifferential,
  demoMnemonic,
  demoOptionDiscard,
  demoTutor,
} from './data/demoAiMocks.js';

function envFlagOn(name: string): boolean {
  const value = String(process.env[name] || '')
    .trim()
    .toLowerCase();
  return value === 'true' || value === '1' || value === 'yes';
}

/** Public demo: ignore API keys and serve the fictional bank only. */
export function isServerDemoMode(): boolean {
  return envFlagOn('DEMO_MODE') || envFlagOn('VITE_DEMO_MODE');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGenAIClient(): GoogleGenAI | null {
  if (isServerDemoMode()) {
    return null;
  }
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!apiKey || apiKey === 'undefined' || apiKey === 'null') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const SPECIALTIES = {
  INTERNAL_MEDICINE: 'Medicina Interna e Infecciosas',
  CARDIOLOGY: 'Cardiología y Neumología',
  DIGESTIVE_SURGERY: 'Aparato Digestivo y Cirugía General',
  PEDIATRICS: 'Pediatría',
  GYNECOLOGY: 'Ginecología y Obstetricia',
  NEUROLOGY: 'Neurología y Neurocirugía',
  PSYCHIATRY: 'Psiquiatría',
  FAMILY_MEDICINE: 'Medicina de Familia y Urgencias',
};

const DIFFICULTIES = {
  TRAINING: 'Entrenamiento MIR Estándar',
  ADVANCED: 'Casos Complejos y Atípicos',
  RANDOM: 'Bloque Mixto Calibrado',
};

const FOCUS_FILTERS = {
  ALL: 'Todos los enfoques MIR',
};

const clinicalClueSchema = {
  type: Type.OBJECT,
  properties: {
    quote: {
      type: Type.STRING,
      description:
        'Cita textual EXACTA extraída palabra por palabra del caso clínico (vignette) que actúa como pista o como ruido.',
    },
    category: {
      type: Type.STRING,
      description:
        "Clasificación táctica del fragmento: 'demografia_contexto', 'pivote_diagnostico', 'dato_excluyente' o 'ruido_distractor'.",
    },
    significance: {
      type: Type.STRING,
      description:
        'Qué orienta clínicamente este dato (por qué apunta hacia la respuesta correcta, qué descarta o por qué es un distractor del enunciado).',
    },
  },
  required: ['quote', 'category', 'significance'],
};

const optionBreakdownSchema = {
  type: Type.OBJECT,
  properties: {
    key: {
      type: Type.STRING,
      description: "Letra de la opción ('A', 'B', 'C' o 'D').",
    },
    isCorrect: {
      type: Type.BOOLEAN,
      description: 'True si es la opción correcta, false si es un distractor.',
    },
    distractorRole: {
      type: Type.STRING,
      description:
        "Etiqueta quirúrgica del rol de la opción. Ejemplos: 'Respuesta Correcta', 'Trampa de escalón diagnóstico/terapéutico', 'Duelo de opciones opuestas', 'Cuantificador absoluto / Extremismo', 'Asociación clásica fuera de contexto', 'Oveja negra / Incongruencia fisiopatológica'.",
    },
    tacticalAnalysis: {
      type: Type.STRING,
      description:
        'Análisis quirúrgico de qué hace esta opción: por qué un opositor caería en la trampa, qué dato del caso la invalida o cómo descartarla con técnica de examen MIR.',
    },
  },
  required: ['key', 'isCorrect', 'distractorRole', 'tacticalAnalysis'],
};

const surgicalAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    questionType: {
      type: Type.STRING,
      description:
        "Reconocimiento del tipo de pregunta MIR (ej. 'Actitud terapéutica inmediata (Siguiente paso)', 'Diagnóstico clínico de sospecha', 'Prueba de confirmación (Gold Standard)', 'Mecanismo fisiopatológico / Etiología', 'Pregunta negativa (Señale la FALSA)').",
    },
    whatItSays: {
      type: Type.STRING,
      description:
        'Qué dice la pregunta literalmente: traducción directa y concisa de la última frase (lead-in).',
    },
    whatItSeeks: {
      type: Type.STRING,
      description:
        'Qué busca realmente el tribunal del MIR con esta pregunta: qué distinción clínica, protocolo o trampa conceptual está evaluando en el fondo.',
    },
    howToApproach: {
      type: Type.STRING,
      description:
        'Cómo se enfoca quirúrgicamente la pregunta: estrategia de lectura invertida (lead-in primero), qué buscar al leer el caso y cómo filtrar las 4 opciones.',
    },
    clinicalClues: {
      type: Type.ARRAY,
      description:
        'Entre 3 y 5 fragmentos exactos de la viñeta clínica que orientan el caso (incluyendo datos pivote, excluyentes y al menos un dato de contexto o ruido distractor si existe).',
      items: clinicalClueSchema,
    },
    optionBreakdowns: {
      type: Type.ARRAY,
      description:
        'Disección quirúrgica de las 4 opciones (A, B, C y D) explicando cómo actúan los distractores y por qué triunfa la correcta.',
      items: optionBreakdownSchema,
    },
    decisionAlgorithm: {
      type: Type.ARRAY,
      description:
        'Arreglo de 3 a 4 pasos secuenciales y breves que resumen el algoritmo mental de decisión clínica para resolver el caso sin dudar.',
      items: { type: Type.STRING },
    },
    mirPearl: {
      type: Type.STRING,
      description:
        'Perla de alto rendimiento MIR o regla mnemotécnica clave para llevarse al día del examen.',
    },
  },
  required: [
    'questionType',
    'whatItSays',
    'whatItSeeks',
    'howToApproach',
    'clinicalClues',
    'optionBreakdowns',
    'decisionAlgorithm',
    'mirPearl',
  ],
};

const questionSchema = {
  type: Type.OBJECT,
  properties: {
    vignette: {
      type: Type.STRING,
      description:
        'Viñeta clínica realista estilo examen MIR España: edad, sexo, antecedentes médicos/farmacológicos relevantes, motivo de consulta, exploración física con constantes vitales y pruebas complementarias (analítica, imagen o ECG).',
    },
    question: {
      type: Type.STRING,
      description:
        'Pregunta final (lead-in) clara y directa al estilo del Ministerio de Sanidad de España.',
    },
    options: {
      type: Type.ARRAY,
      description:
        'Exactamente 4 opciones de respuesta (claves A, B, C y D) altamente competitivas y diseñadas con patrones reales de distractores MIR.',
      items: {
        type: Type.OBJECT,
        properties: {
          key: {
            type: Type.STRING,
            description: 'Letra de la opción (A, B, C, D).',
          },
          text: {
            type: Type.STRING,
            description: 'Texto de la opción de respuesta.',
          },
        },
        required: ['key', 'text'],
      },
    },
    correctAnswerKey: {
      type: Type.STRING,
      description: "Letra de la respuesta correcta ('A', 'B', 'C' o 'D').",
    },
    explanation: {
      type: Type.STRING,
      description:
        'Explicación médica integradora del cuadro clínico, fisiopatología y manejo según las guías clínicas españolas y europeas vigentes.',
    },
    surgicalAnalysis: surgicalAnalysisSchema,
  },
  required: [
    'vignette',
    'question',
    'options',
    'correctAnswerKey',
    'explanation',
    'surgicalAnalysis',
  ],
};

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: questionSchema,
    },
  },
  required: ['questions'],
};

function getSpecialtyContext(specialty: string) {
  switch (specialty) {
    case SPECIALTIES.INTERNAL_MEDICINE:
      return 'Prioriza patología infecciosa (endocarditis, meningitis, infecciones nosocomiales, VIH, fiebre de origen desconocido), enfermedades autoinmunes sistémicas (LES, vasculitis, sarcoidosis), desequilibrios hidroelectrolíticos y ácido-base.';
    case SPECIALTIES.CARDIOLOGY:
      return 'Prioriza síndrome coronario agudo (SCACEST/SCASEST), insuficiencia cardíaca según guías ESC, valvulopatías, taquiarritmias/fibrilación auricular, tromboembolismo pulmonar, EPOC, asma y derrame pleural.';
    case SPECIALTIES.DIGESTIVE_SURGERY:
      return 'Prioriza patología hepatobiliar (colangitis, colecistitis, cirrosis y sus descompensaciones), pancreatitis aguda, enfermedad inflamatoria intestinal, abdomen agudo quirúrgico, obstrucción intestinal y cáncer colorrectal.';
    case SPECIALTIES.PEDIATRICS:
      return 'Prioriza patología neonatal (ictericia, distrés respiratorio), exantemas infecciosos de la infancia, bronquiolitis/asma pediátrico, convulsiones febriles, calendario vacunal, cardiopatías congénitas y urgencias digestivas pediátricas (invaginación, estenosis hipertrófica de píloro).';
    case SPECIALTIES.GYNECOLOGY:
      return 'Prioriza hemorragias del primer y tercer trimestre (ectópico, placenta previa, abruptio), estados hipertensivos del embarazo (preeclampsia, síndrome HELLP), patología cervical/VPH, cáncer de mama y endometrio, y amenorreas.';
    case SPECIALTIES.NEUROLOGY:
      return 'Prioriza código ictus (isquémico vs hemorrágico, fibrinolisis y trombectomía mecánica), cefaleas, epilepsia, esclerosis múltiple, miastenia gravis, síndrome de Guillain-Barré, trastornos del movimiento y compresión medular.';
    case SPECIALTIES.PSYCHIATRY:
      return 'Prioriza diagnóstico diferencial de trastornos psicóticos, depresión mayor y riesgo suicida, trastorno bipolar, intoxicaciones y abstinencias (alcohol, opioides, benzodiacepinas), y efectos adversos de psicofármacos (síndrome neuroléptico maligno vs serotoninérgico, intoxicación por litio).';
    case SPECIALTIES.FAMILY_MEDICINE:
      return 'Prioriza manejo integral en urgencias y atención primaria, cribados poblacionales, factores de riesgo cardiovascular, diabetes mellitus tipo 2 y sus complicaciones agudas, manejo del dolor, intoxicaciones agudas y bioética/medicina preventiva.';
    default:
      return '';
  }
}

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const demo = isServerDemoMode();
    res.status(200).json({
      status: 'ok',
      demo,
      ai: demo ? 'disabled' : 'used_only_when_a_key_is_configured',
    });
  });

  function getFallbackQuestions(specialty: string, count: number) {
    const demo = isServerDemoMode();
    if (specialty && specialty.includes('+')) {
      const list = specialty
        .split('+')
        .map((s) => s.trim())
        .filter(Boolean);
      return demo
        ? getDemoMultiSpecialtyQuestions(list, count)
        : getCuratedMultiSpecialtyMirQuestions(list, count);
    }
    return demo
      ? getDemoQuestions(specialty, count)
      : getCuratedMirQuestions(specialty, count);
  }

  interface GeminiCallParams {
    prompt: string;
    systemInstruction?: string;
    responseSchema?: any;
    thinkingLevel?: ThinkingLevel;
    primaryModel?: string;
  }

  // Ejecutor resiliente con mitigación activa de 'rate exceeded' (429 / RESOURCE_EXHAUSTED):
  // 1. Prioriza 'gemini-3.8-flash'
  // 2. Si se alcanza el límite de velocidad o cuota, reintenta tras un backoff de 700ms
  // 3. Si persiste el límite, conmuta de inmediato a 'gemini-3.1-flash-lite' (menor consumo de cuota)
  // 4. Si todo el cupo de IA está agotado, retorna null para que el endpoint sirva el respaldo médico calibrado
  async function callGeminiResilient(
    ai: GoogleGenAI,
    params: GeminiCallParams
  ): Promise<string | null> {
    const models = [
      params.primaryModel || 'gemini-3.8-flash',
      'gemini-3.1-flash-lite',
    ];

    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const config: any = {
            responseMimeType: 'application/json',
          };
          if (params.responseSchema) {
            config.responseSchema = params.responseSchema;
          }
          if (params.systemInstruction) {
            config.systemInstruction = params.systemInstruction;
          }
          if (params.thinkingLevel !== undefined) {
            config.thinkingConfig = { thinkingLevel: params.thinkingLevel };
          }

          const response = await ai.models.generateContent({
            model,
            contents: params.prompt,
            config,
          });

          const text = (response.text ?? '').trim();
          if (text) {
            return text;
          }
        } catch (err: any) {
          const errMsg = String(err?.message || err || '').toLowerCase();
          const isRateLimit =
            errMsg.includes('rate') ||
            errMsg.includes('429') ||
            errMsg.includes('quota') ||
            errMsg.includes('exhausted') ||
            errMsg.includes('resource_exhausted');

          console.warn(`[Gemini API] Aviso con modelo ${model} (intento ${attempt + 1}): ${errMsg}`);

          if (isRateLimit && attempt === 0) {
            await new Promise((r) => setTimeout(r, 700));
            continue;
          }
          break;
        }
      }
    }

    return null;
  }

  // 1. Endpoint: ¿Por qué es falsa esta opción? (Ahorro de tokens: consulta puntual de distractor)
  app.post('/api/ai/option-discard', async (req, res) => {
    const { vignette, leadIn, optionKey, optionText, correctKey, correctText, specialty } = req.body || {};

    if (isServerDemoMode()) {
      return res.json(demoOptionDiscard(optionKey || 'X'));
    }

    const fallbackResponse = {
      optionKey: optionKey || 'X',
      discardReason: `La opción ${optionKey} no se ajusta a la cronología ni al estado clínico prioritario del paciente en este momento.`,
      whenWouldItBeCorrect: `Sería la opción correcta en fases posteriores o si el paciente se presentara de forma estable sin signos de alarma.`,
      clinicalTrap: 'Distractor clásico de escalón terapéutico invertido o prueba complementaria prematura.',
      keyPivot: 'Revisa las constantes vitales y el tiempo de evolución en el caso.',
    };

    const ai = getGenAIClient();
    if (!ai) {
      return res.json(fallbackResponse);
    }

    try {
      const prompt = `Actúa como Catedrático y Miembro del Tribunal Calificador del examen MIR de España.
El opositor quiere saber quirúrgicamente POR QUÉ LA OPCIÓN "${optionKey}" ES FALSA o incorrecta en este caso clínico específico.

CASO CLÍNICO:
"${vignette || ''}"

PREGUNTA (Lead-in):
"${leadIn || ''}"

OPCIÓN A ANALIZAR (Incorrecta):
Clave: ${optionKey} - "${optionText}"

RESPUESTA CORRECTA:
Clave: ${correctKey} - "${correctText}"

Responde con precisión quirúrgica de técnica de examen MIR:
1. discardReason: Por qué esta opción es incorrecta en este caso específico (qué dato de la viñeta la invalida o la hace inferior a la correcta).
2. whenWouldItBeCorrect: En qué situación clínica hipotética o variante del MIR SÍ sería la opción correcta de elección (clave de estudio comparativo).
3. clinicalTrap: Qué tipo de trampa del tribunal representa (ej. trampa de escalón terapéutico, cuantificador absoluto, confusión de protocolo, distractor cronológico).
4. keyPivot: El dato pivote de la viñeta que permite descartarla en 5 segundos.`;

      const discardSchema = {
        type: Type.OBJECT,
        properties: {
          optionKey: { type: Type.STRING },
          discardReason: { type: Type.STRING },
          whenWouldItBeCorrect: { type: Type.STRING },
          clinicalTrap: { type: Type.STRING },
          keyPivot: { type: Type.STRING },
        },
        required: ['optionKey', 'discardReason', 'whenWouldItBeCorrect', 'clinicalTrap', 'keyPivot'],
      };

      const text = await callGeminiResilient(ai, {
        prompt,
        responseSchema: discardSchema,
        thinkingLevel: ThinkingLevel.LOW,
      });

      if (text) {
        const json = JSON.parse(text);
        if (json && json.discardReason) {
          return res.json(json);
        }
      }

      return res.json(fallbackResponse);
    } catch {
      return res.json(fallbackResponse);
    }
  });

  // 2. Endpoint: Tutor Clínico IA para dudas concretas del caso
  app.post('/api/ai/tutor-explain', async (req, res) => {
    const { vignette, leadIn, correctAnswerKey, explanation, userDoubt } = req.body || {};

    if (isServerDemoMode()) {
      return res.json(demoTutor(explanation || ''));
    }

    const fallbackResponse = {
      tutorSummary: 'El tribunal evalúa el reconocimiento del patrón sindrómico prioritario y su manejo inmediato.',
      coreRationale: explanation || 'La respuesta correcta se basa en las guías clínicas españolas y europeas vigentes para esta patología.',
      keyCheckpoints: [
        'Identificar el dato pivote rector en el enunciado antes de mirar las opciones.',
        'Comprobar siempre la presencia de criterios de gravedad o inestabilidad hemodinámica.',
        'Descartar distractores con afirmaciones tajantes o cronología invertida.',
      ],
      clinicalRecommendation: 'Anota la perla de este caso en tus tarjetas de repaso espaciado para afianzar la técnica de examen.',
    };

    const ai = getGenAIClient();
    if (!ai) {
      return res.json(fallbackResponse);
    }

    try {
      const prompt = `Eres un Tutor Clínico de Alto Rendimiento para médicos opositores al examen MIR (España).
Un alumno tiene la siguiente duda concreta sobre esta pregunta del examen MIR:
DUDA DEL ALUMNO: "${userDoubt || '¿Por qué la respuesta correcta es la mejor opción y qué distingue este caso?'}"

CASO CLÍNICO:
"${vignette || ''}"

PREGUNTA:
"${leadIn || ''}"

RESPUESTA CORRECTA: "${correctAnswerKey}"
EXPLICACIÓN BASE: "${explanation || ''}"

Proporciona una respuesta pedagógica, directa y orientada a técnica de examen MIR:
1. tutorSummary: Resumen directo respondiendo a su duda en 2-3 frases claras.
2. coreRationale: El razonamiento clínico y fisiopatológico definitivo.
3. keyCheckpoints: Arreglo de 3 puntos clave o señales de alarma a recordar el día del examen.
4. clinicalRecommendation: Una recomendación táctica de cómo no volver a fallar una pregunta similar.`;

      const tutorSchema = {
        type: Type.OBJECT,
        properties: {
          tutorSummary: { type: Type.STRING },
          coreRationale: { type: Type.STRING },
          keyCheckpoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          clinicalRecommendation: { type: Type.STRING },
        },
        required: ['tutorSummary', 'coreRationale', 'keyCheckpoints', 'clinicalRecommendation'],
      };

      const text = await callGeminiResilient(ai, {
        prompt,
        responseSchema: tutorSchema,
        thinkingLevel: ThinkingLevel.LOW,
      });

      if (text) {
        const json = JSON.parse(text);
        if (json && json.tutorSummary) {
          return res.json(json);
        }
      }

      return res.json(fallbackResponse);
    } catch {
      return res.json(fallbackResponse);
    }
  });

  // 3. Endpoint: Generador de Mnemotecnias Clínicas Personalizadas
  app.post('/api/ai/mnemonic', async (req, res) => {
    const { topic, clinicalConcept, question, correctAnswerText, mirPearl } = req.body || {};

    if (isServerDemoMode()) {
      return res.json(demoMnemonic());
    }

    const fallbackResponse = {
      rule: 'REGLA DE ORO MIR',
      mnemonicBreakdown: [
        'P - Pivote clínico en el enunciado',
        'E - Excluir opciones absolutas',
        'R - Recordar criterio de gravedad',
        'L - Lead-in primero siempre',
        'A - Actuar según guías oficiales',
      ],
      explanation: 'Asocia el dato clínico pivote con la opción correcta para fijarlo a largo plazo.',
      retentionHook: 'Cuando leas este síntoma pivote en el MIR, piensa inmediatamente en esta conducta.',
    };

    const ai = getGenAIClient();
    if (!ai) {
      return res.json(fallbackResponse);
    }

    try {
      const prompt = `Eres un neuroeducador y profesor del examen MIR de España experto en mnemotecnias médicas de alto impacto.
Crea una regla mnemotécnica en español, divertida, memorable e inolvidable para fijar este concepto médico del examen MIR:

TEMA / CONCEPTO: "${topic || ''} - ${clinicalConcept || ''}"
PREGUNTA / SITUACIÓN: "${question || ''}"
RESPUESTA CORRECTA: "${correctAnswerText || ''}"
PERLA MIR: "${mirPearl || ''}"

Responde con:
1. rule: Un acrónimo ingenioso, frase corta o juego de palabras (ej. "PÉNTADA DE REYNOLDS = SHOCK BILIAR", "CRITERIOS DUKE = MAJOR Y MINOR").
2. mnemonicBreakdown: Desglose letra a letra o palabra a palabra en un arreglo de strings claros.
3. explanation: Explicación de 1 párrafo de por qué funciona esta asociación.
4. retentionHook: El "gancho mental" o truco visual para evocarlo en menos de 3 segundos bajo presión de examen.`;

      const mnemonicSchema = {
        type: Type.OBJECT,
        properties: {
          rule: { type: Type.STRING },
          mnemonicBreakdown: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          explanation: { type: Type.STRING },
          retentionHook: { type: Type.STRING },
        },
        required: ['rule', 'mnemonicBreakdown', 'explanation', 'retentionHook'],
      };

      const text = await callGeminiResilient(ai, {
        prompt,
        responseSchema: mnemonicSchema,
        thinkingLevel: ThinkingLevel.LOW,
      });

      if (text) {
        const json = JSON.parse(text);
        if (json && json.rule) {
          return res.json(json);
        }
      }

      return res.json(fallbackResponse);
    } catch {
      return res.json(fallbackResponse);
    }
  });

  // 4. Endpoint: Comparador de Diagnóstico Diferencial entre opciones dudosas
  app.post('/api/ai/diff-diag', async (req, res) => {
    const { vignette, optionA, optionB } = req.body || {};

    if (isServerDemoMode()) {
      return res.json(
        demoDifferential(optionA?.text || 'Option A', optionB?.text || 'Option B')
      );
    }

    const fallbackResponse = {
      differentiatingFeature: 'Gravedad clínica e indicación de urgencia vs manejo electivo',
      comparisonPoints: [
        {
          criterion: 'Momento de aplicación',
          optionA: optionA?.text ? `Aplicable en: ${optionA.text.substring(0, 50)}...` : 'Opción A',
          optionB: optionB?.text ? `Aplicable en: ${optionB.text.substring(0, 50)}...` : 'Opción B',
        },
        {
          criterion: 'Pivote en la viñeta',
          optionA: 'Requiere confirmación previa o cuadro estable.',
          optionB: 'Prioridad ante datos de gravedad o urgencia vital.',
        },
      ],
      verdictInThisCase: 'En este caso específico, el factor de gravedad determina cuál es la opción correcta.',
    };

    const ai = getGenAIClient();
    if (!ai) {
      return res.json(fallbackResponse);
    }

    try {
      const prompt = `Eres un Catedrático de Medicina y experto en Diagnóstico Diferencial del examen MIR.
El alumno está dudando entre dos opciones concretas de la pregunta:
OPCIÓN A: [${optionA?.key || 'A'}] "${optionA?.text || ''}"
OPCIÓN B: [${optionB?.key || 'B'}] "${optionB?.text || ''}"

CASO CLÍNICO:
"${vignette || ''}"

Elabora un comparador quirúrgico para que el opositor aprenda a distinguir ambas entidades/medidas:
1. differentiatingFeature: La diferencia conceptual principal (ej. "Manejo urgente vs diferido", "Fármaco de 1ª línea vs 2ª línea", "Prueba de despistaje vs Gold Standard").
2. comparisonPoints: Arreglo de 2 a 4 criterios comparativos en paralelo (criterion, optionA, optionB).
3. verdictInThisCase: Por qué en ESTE caso particular gana una sobre la otra según los datos de la viñeta.`;

      const diffSchema = {
        type: Type.OBJECT,
        properties: {
          differentiatingFeature: { type: Type.STRING },
          comparisonPoints: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                criterion: { type: Type.STRING },
                optionA: { type: Type.STRING },
                optionB: { type: Type.STRING },
              },
              required: ['criterion', 'optionA', 'optionB'],
            },
          },
          verdictInThisCase: { type: Type.STRING },
        },
        required: ['differentiatingFeature', 'comparisonPoints', 'verdictInThisCase'],
      };

      const text = await callGeminiResilient(ai, {
        prompt,
        responseSchema: diffSchema,
        thinkingLevel: ThinkingLevel.LOW,
      });

      if (text) {
        const json = JSON.parse(text);
        if (json && json.differentiatingFeature) {
          return res.json(json);
        }
      }

      return res.json(fallbackResponse);
    } catch {
      return res.json(fallbackResponse);
    }
  });

  // 5. Endpoint: Generación de preguntas por Tema Específico o Temas a Reforzar (Plan Maestro / PRO)
  app.post('/api/questions/generate-topic', async (req, res) => {
    const { topic, quantity, difficulty } = req.body || {};

    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return res.status(400).json({ error: 'Debes indicar el tema específico o debilidad a reforzar.' });
    }

    const safeQuantity = Math.min(Math.max(Number(quantity) || 1, 1), 5);
    const cleanTopic = topic.trim();
    const demo = isServerDemoMode();
    const fallbackQuestions = demo
      ? getDemoQuestions(SPECIALTIES.INTERNAL_MEDICINE, safeQuantity)
      : getCuratedMirQuestions(SPECIALTIES.INTERNAL_MEDICINE, safeQuantity);

    if (demo) {
      return res.json({
        questions: fallbackQuestions,
        source: 'demo_bank',
        topic: cleanTopic,
      });
    }

    const ai = getGenAIClient();
    if (!ai) {
      return res.json({
        questions: fallbackQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
        topic: cleanTopic,
      });
    }

    try {
      const systemInstruction = `Eres un Catedrático de Medicina y miembro experto del Tribunal Calificador del examen MIR (Médico Interno Residente) de España.
El opositor ha seleccionado un TEMA ESPECÍFICO O ÁREA DEBILITADA que necesita reforzar en su Plan Maestro: "${cleanTopic}".
Genera preguntas de caso clínico de alto rendimiento centradas EXCLUSIVAMENTE en este tema ("${cleanTopic}"), con 4 opciones (A, B, C, D) y Análisis Quirúrgico completo (questionType, whatItSays, whatItSeeks, howToApproach, clinicalClues con citas textuales exactas, optionBreakdowns para las 4 opciones, decisionAlgorithm y mirPearl).`;

      const prompt = `Genera ${safeQuantity} casos clínicos estilo MIR España centrados en el tema específico: "${cleanTopic}".
Dificultad solicitada: ${difficulty || 'Entrenamiento MIR Estándar'}.
Asegúrate de evaluar las dudas más frecuentes, trampas del tribunal y algoritmos diagnósticos/terapéuticos clave de este tema.`;

      const text = await callGeminiResilient(ai, {
        prompt,
        systemInstruction,
        responseSchema,
        thinkingLevel: ThinkingLevel.LOW,
      });

      if (text) {
        const parsedData = JSON.parse(text);
        if (parsedData.questions && Array.isArray(parsedData.questions) && parsedData.questions.length > 0) {
          return res.json({
            questions: parsedData.questions,
            source: 'gemini_topic',
            topic: cleanTopic,
          });
        }
      }

      return res.json({
        questions: fallbackQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
        topic: cleanTopic,
      });
    } catch {
      return res.json({
        questions: fallbackQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
        topic: cleanTopic,
      });
    }
  });

  // 6. Endpoint principal: Preguntas de bloque de simulación
  // By default this serves the local fictional case bank (no model call).
  // Si useAiGeneration === true, intenta generar con IA usando gemini-3.8-flash y failover a gemini-3.1-flash-lite, con respaldo garantizado.
  app.post('/api/questions/generate', async (req, res) => {
    const { specialty, quantity, difficulty, focusFilter, useAiGeneration } = req.body || {};

    if (!specialty || !quantity) {
      return res.status(400).json({
        error: 'Debes indicar la especialidad y la cantidad de preguntas.',
      });
    }

    const safeQuantity = Math.min(Math.max(Number(quantity) || 1, 1), 15);
    const curatedQuestions = getFallbackQuestions(specialty, safeQuantity);

    // Servir directamente del banco calibrado para garantizar fluidez y 0 consumo de tokens
    if (!useAiGeneration) {
      return res.json({
        questions: curatedQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
      });
    }

    const ai = getGenAIClient();
    if (!ai) {
      return res.json({
        questions: curatedQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
      });
    }

    try {
      const specialtyContext = getSpecialtyContext(specialty);
      const difficultyPrompt =
        difficulty === DIFFICULTIES.ADVANCED
          ? 'Nivel de dificultad ALTO (Casos complejos del examen MIR con presentaciones atípicas, comorbilidades que obligan a ajustar el tratamiento o escalones diagnósticos finos).'
          : difficulty === DIFFICULTIES.TRAINING
          ? 'Nivel de dificultad ESTÁNDAR MIR (Casos clásicos de alto rendimiento muy preguntados en convocatorias oficiales del MIR).'
          : 'Combina preguntas de dificultad media y alta calibradas según el examen oficial MIR de España.';

      const focusPrompt =
        focusFilter && focusFilter !== FOCUS_FILTERS.ALL
          ? `Enfoca preferentemente las preguntas hacia el tipo: "${focusFilter}".`
          : 'Varía los tipos de pregunta entre diagnóstico más probable, actitud terapéutica/siguiente paso, prueba diagnóstica de elección y mecanismo fisiopatológico.';

      const systemInstruction = `Eres un Catedrático de Medicina y miembro experto del Tribunal Calificador del examen MIR de España. Genera preguntas de casos clínicos con análisis quirúrgico completo.`;
      const prompt = `Genera ${Math.min(safeQuantity, 5)} preguntas de caso clínico estilo MIR España para la especialidad de "${specialty}".
${specialtyContext}
${difficultyPrompt}
${focusPrompt}`;

      const text = await callGeminiResilient(ai, {
        prompt,
        systemInstruction,
        responseSchema,
        thinkingLevel: ThinkingLevel.LOW,
      });

      if (text) {
        const parsedData = JSON.parse(text);
        if (
          parsedData.questions &&
          Array.isArray(parsedData.questions) &&
          parsedData.questions.length > 0
        ) {
          return res.json({
            questions: parsedData.questions,
            source: 'gemini',
          });
        }
      }

      return res.json({
        questions: curatedQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
      });
    } catch {
      return res.json({
        questions: curatedQuestions,
        source: isServerDemoMode() ? 'demo_bank' : 'curated_mir_bank',
      });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const PORT = Number(process.env.PORT) || 3000;

  const isProduction =
    process.env.NODE_ENV === 'production' ||
    process.env.npm_lifecycle_event === 'start' ||
    Boolean(process.env.K_SERVICE);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Simula_MIR activo en http://0.0.0.0:${PORT}`);
  });
}

// En Vercel la app se sirve como función serverless desde api/index.ts
if (!process.env.VERCEL) {
  startServer();
}
