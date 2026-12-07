import type { QuestionData } from '../types';

/**
 * Original fictional cases for the public demo.
 * They are not copies of official exam papers.
 */

export const DEMO_CASE_LABEL = 'Fictional demo case';

interface DemoCaseInput {
  vignette: string;
  question: string;
  options: [string, string, string, string];
  correct: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  questionType: string;
  whatItSeeks: string;
  pearl: string;
  pivotQuote: string;
  pivotWhy: string;
  noiseQuote?: string;
}

function buildDemoCase(input: DemoCaseInput): QuestionData {
  const keys = ['A', 'B', 'C', 'D'] as const;
  return {
    vignette: input.vignette,
    question: input.question,
    options: keys.map((key, index) => ({
      key,
      text: input.options[index],
    })),
    correctAnswerKey: input.correct,
    explanation: `${input.explanation} (${DEMO_CASE_LABEL}.)`,
    surgicalAnalysis: {
      questionType: input.questionType,
      whatItSays: input.question,
      whatItSeeks: input.whatItSeeks,
      howToApproach:
        'Read the last sentence first, then find the one finding that sets the time window or the severity. This vignette was written for the public demo.',
      clinicalClues: [
        ...(input.noiseQuote
          ? [
              {
                quote: input.noiseQuote,
                category: 'ruido_distractor' as const,
                significance:
                  'Background color. It does not change the next step in this fictional case.',
              },
            ]
          : []),
        {
          quote: input.pivotQuote,
          category: 'pivote_diagnostico' as const,
          significance: input.pivotWhy,
        },
      ],
      optionBreakdowns: keys.map((key) => ({
        key,
        isCorrect: key === input.correct,
        distractorRole:
          key === input.correct
            ? 'Correct next step in this fictional case'
            : 'Nearby step that does not match this vignette',
        tacticalAnalysis:
          key === input.correct
            ? input.explanation
            : 'Reasonable in another presentation. Here it skips or delays the step the vignette is asking for.',
      })),
      decisionAlgorithm: [
        '1. Name the syndrome from the pivot finding.',
        '2. Check stability and the time window.',
        '3. Choose the next step that matches that window.',
      ],
      mirPearl: input.pearl,
    },
  };
}

export const DEMO_QUESTION_BANK: Record<string, QuestionData[]> = {
  'Aparato Digestivo y Cirugía General': [
    buildDemoCase({
      vignette:
        'Fictional patient, a 54-year-old man, comes in after two days of severe epigastric pain radiating to the back, with nausea. He drinks alcohol daily. Temperature 37.4 ºC, blood pressure 128/76 mmHg, heart rate 96 bpm. Lipase is 1,840 U/L (reference < 60). There is no rebound tenderness. Lactate and creatinine are normal.',
      question:
        'What is the most appropriate next step in this fictional case?',
      options: [
        'Emergency exploratory laparotomy tonight.',
        'Admit, give intravenous fluids, analgesia, and nil by mouth while assessing severity.',
        'Start oral antibiotics for seven days and discharge from the emergency department.',
        'Urgent ERCP now, before any fluid resuscitation.',
      ],
      correct: 'B',
      explanation:
        'This is a textbook-style acute pancreatitis vignette: pain to the back plus a lipase more than three times normal, and the patient is hemodynamically stable without peritonitis. Initial care is supportive. Surgery and ERCP are not the first move without cholangitis or a necrotic collection that needs drainage.',
      questionType: 'Next step — fictional acute pancreatitis',
      whatItSeeks:
        'Whether you start with supportive care in stable interstitial pancreatitis instead of an operation or an immediate ERCP.',
      pearl:
        'Stable acute pancreatitis: fluids, pain control, and severity scoring before any procedure.',
      pivotQuote: 'Lipase is 1,840 U/L',
      pivotWhy: 'Lipase well above three times the upper limit supports acute pancreatitis.',
      noiseQuote: 'He drinks alcohol daily',
    }),
  ],
  'Cardiología y Neumología': [
    buildDemoCase({
      vignette:
        'Fictional patient, a 71-year-old woman with hypertension, has had palpitations for six hours. She is comfortable. Blood pressure 136/82 mmHg, heart rate 142 bpm, oxygen saturation 97% on room air. The ECG shows an irregularly irregular narrow-complex rhythm and no ST elevation. She has no chest pain.',
      question: 'What is the most appropriate initial treatment in this fictional case?',
      options: [
        'Immediate synchronized cardioversion.',
        'Rate control with a beta blocker, plus anticoagulation planning.',
        'Fibrinolysis with alteplase.',
        'Discharge with no treatment because the QRS is narrow.',
      ],
      correct: 'B',
      explanation:
        'The rhythm is atrial fibrillation with a rapid ventricular response, and the patient is stable. Unstable features (shock, ischemia, severe heart failure) are absent, so the first move is rate control rather than emergency cardioversion or fibrinolysis.',
      questionType: 'Initial treatment — fictional atrial fibrillation',
      whatItSeeks:
        'Stable versus unstable AF. Stability here means rate control, not an immediate shock.',
      pearl:
        'Stable rapid AF: control the rate first. Shock the patient who is unstable.',
      pivotQuote: 'Blood pressure 136/82 mmHg',
      pivotWhy: 'Normal blood pressure and no chest pain mark this as stable AF.',
      noiseQuote: 'a 71-year-old woman with hypertension',
    }),
  ],
  'Medicina Interna e Infecciosas': [
    buildDemoCase({
      vignette:
        'Fictional patient, a 67-year-old man with COPD, has had fever and a productive cough for three days. Blood pressure 118/70 mmHg, heart rate 98 bpm, respiratory rate 22 breaths/min, oxygen saturation 93% on room air. Chest X-ray shows a right lower-lobe consolidation. Confusion is absent and urea is normal.',
      question: 'Where should this fictional patient be treated first?',
      options: [
        'Outpatient oral antibiotics with no further observation.',
        'Hospital admission and empiric antibiotics for community-acquired pneumonia.',
        'Immediate intubation and intensive-care admission.',
        'High-dose steroids alone, without antibiotics.',
      ],
      correct: 'B',
      explanation:
        'Focal consolidation plus fever and cough is community-acquired pneumonia. Respiratory rate 22 and saturation 93% are enough to admit. He is not in septic shock and does not need immediate intubation, and steroids do not replace antibiotics.',
      questionType: 'Disposition — fictional pneumonia',
      whatItSeeks:
        'A severity check that lands between “send home” and “intubate now”.',
      pearl:
        'New consolidation, hypoxia, and tachypnea: admit and treat pneumonia. Do not wait for a sputum culture to start antibiotics.',
      pivotQuote: 'oxygen saturation 93% on room air',
      pivotWhy: 'Hypoxia plus a lobar infiltrate is a reason to admit, not to discharge.',
      noiseQuote: 'a 67-year-old man with COPD',
    }),
  ],
  Pediatría: [
    buildDemoCase({
      vignette:
        'Fictional patient, a 6-month-old infant, has had a runny nose for two days and now feeds less, with wheeze. Temperature 37.8 ºC, respiratory rate 52 breaths/min, oxygen saturation 96% on room air. There is subcostal retraction and bilateral wheeze, no stridor, and the child is alert. The parents say a sibling had a cold.',
      question: 'What is the most appropriate initial management in this fictional case?',
      options: [
        'Routine antibiotics for seven days.',
        'Supportive care with oxygen if needed, hydration, and nasal suction. Do not give routine bronchodilators or steroids.',
        'Immediate endotracheal intubation.',
        'Oral dexamethasone as the only treatment, then discharge.',
      ],
      correct: 'B',
      explanation:
        'A young infant with a viral prodrome, wheeze, and retractions has bronchiolitis. Care is supportive. Routine antibiotics, steroids, and bronchodilators are not the initial treatment when the child is alert and saturating 96%.',
      questionType: 'Initial management — fictional bronchiolitis',
      whatItSeeks:
        'Recognition that bronchiolitis is treated with support, not with a default antibiotic or steroid.',
      pearl:
        'Infant, viral prodrome, wheeze: bronchiolitis. Support feeding and oxygen. Skip routine steroids and antibiotics.',
      pivotQuote: 'bilateral wheeze, no stridor',
      pivotWhy:
        'Wheeze without stridor in an infant after a cold fits bronchiolitis rather than croup or epiglottitis.',
      noiseQuote: 'a sibling had a cold',
    }),
  ],
  'Ginecología y Obstetricia': [
    buildDemoCase({
      vignette:
        'Fictional patient, a 28-year-old woman, has had 6 weeks of amenorrhea, then sudden left lower abdominal pain and light vaginal spotting. Blood pressure 122/74 mmHg, heart rate 88 bpm. She is tender on the left and has no peritonitis. Urine pregnancy test is positive. Transvaginal ultrasound shows an empty uterus and a left adnexal mass.',
      question: 'What is the most appropriate next step in this fictional case?',
      options: [
        'Reassure her that spotting in early pregnancy is always normal and send her home with no follow-up.',
        'Treat as a suspected ectopic pregnancy: draw a quantitative hCG, give anti-D if she is Rh negative, and arrange urgent gynecology review.',
        'Start misoprostol at home tonight without confirming the location of the pregnancy.',
        'Book a routine anatomy scan at 20 weeks and no earlier visit.',
      ],
      correct: 'B',
      explanation:
        'Amenorrhea, pain, spotting, a positive pregnancy test, an empty uterus, and an adnexal mass are the pattern of ectopic pregnancy until proven otherwise. She is currently stable, so the next step is quantitative hCG, rhesus status, and urgent specialty review — not reassurance or a second-trimester scan.',
      questionType: 'Next step — fictional ectopic pregnancy',
      whatItSeeks:
        'You do not send home a stable but unlocated pregnancy with an adnexal mass.',
      pearl:
        'Positive pregnancy test, empty uterus, adnexal mass: treat as ectopic until a specialist says otherwise.',
      pivotQuote: 'empty uterus and a left adnexal mass',
      pivotWhy: 'An empty uterus plus an adnexal mass in early pregnancy is the pivot for ectopic pregnancy.',
      noiseQuote: 'light vaginal spotting',
    }),
  ],
  'Neurología y Neurocirugía': [
    buildDemoCase({
      vignette:
        'Fictional patient, a 64-year-old man, suddenly could not speak and could not lift his right arm 70 minutes ago. Blood pressure 158/90 mmHg. Glucose is 112 mg/dL. Non-contrast head CT shows no hemorrhage. He is not on anticoagulation. The deficit is still present.',
      question: 'What is the most appropriate next step in this fictional case?',
      options: [
        'Aspirin only, and a clinic visit next week.',
        'Assess for intravenous thrombolysis now, because the onset was under 4.5 hours and the CT shows no blood.',
        'Sublingual nifedipine to drop the systolic pressure below 120 mmHg before any other step.',
        'Lumbar puncture as the first test.',
      ],
      correct: 'B',
      explanation:
        'Sudden focal deficit with a normal non-contrast CT is an ischemic stroke until proven otherwise. At 70 minutes, and with blood pressure below the usual thrombolysis ceiling, the next step is an immediate reperfusion assessment. Lowering the pressure aggressively, or delaying care for a week, loses the time window.',
      questionType: 'Next step — fictional acute stroke',
      whatItSeeks:
        'Time from onset plus a CT without blood. That combination opens the thrombolysis pathway.',
      pearl:
        'Deficit under 4.5 hours and a CT without hemorrhage: call the stroke pathway. Do not send the patient home on aspirin alone.',
      pivotQuote: '70 minutes ago',
      pivotWhy: 'The onset is inside the standard intravenous thrombolysis window.',
      noiseQuote: 'Glucose is 112 mg/dL',
    }),
  ],
  Psiquiatría: [
    buildDemoCase({
      vignette:
        'Fictional patient, a 46-year-old man, stopped daily heavy alcohol use yesterday. He is now tremulous, sweaty, and anxious. Blood pressure 150/92 mmHg, heart rate 118 bpm, temperature 37.3 ºC. He is oriented, has no fever of 39 ºC, and has no neck stiffness. He has not had a seizure.',
      question: 'What is the most appropriate initial medication in this fictional case?',
      options: [
        'Haloperidol alone.',
        'A benzodiazepine, with thiamine, and monitoring for progression of withdrawal.',
        'Immediate therapeutic hypothermia.',
        'Discharge with advice to resume alcohol if the tremor returns.',
      ],
      correct: 'B',
      explanation:
        'Tremor, sweating, tachycardia, and hypertension one day after stopping alcohol are alcohol withdrawal. A benzodiazepine treats the withdrawal; thiamine covers deficiency risk. An antipsychotic alone does not treat the autonomic storm, and sending him out to drink again is not treatment.',
      questionType: 'Initial medication — fictional alcohol withdrawal',
      whatItSeeks:
        'Withdrawal versus delirium tremens versus a primary psychotic illness. This vignette is still the early autonomic stage.',
      pearl:
        'Alcohol withdrawal with tachycardia: benzodiazepine and thiamine. Do not lead with haloperidol.',
      pivotQuote: 'stopped daily heavy alcohol use yesterday',
      pivotWhy: 'The timeline plus tremor and tachycardia is alcohol withdrawal.',
      noiseQuote: 'no neck stiffness',
    }),
  ],
  'Medicina de Familia y Urgencias': [
    buildDemoCase({
      vignette:
        'Fictional patient, a 19-year-old with type 1 diabetes, has vomited for a day and is breathing deeply. Blood pressure 104/68 mmHg, heart rate 120 bpm. Capillary glucose is 428 mg/dL. Venous pH is 7.18 and bicarbonate is 10 mEq/L. Ketones are positive.',
      question: 'What is the first treatment priority in this fictional case?',
      options: [
        'Subcutaneous insulin only, and discharge if the vomiting slows.',
        'Intravenous isotonic saline first, then an intravenous insulin infusion, with potassium replacement as indicated.',
        'Bicarbonate infusion as the only drug.',
        'Oral sugar water, because deep breathing means hypoglycemia.',
      ],
      correct: 'B',
      explanation:
        'Hyperglycemia, acidosis, and ketones are diabetic ketoacidosis. The circulating volume is low, so isotonic saline comes first, followed by intravenous insulin and careful potassium replacement. Subcutaneous insulin and discharge are not enough, and bicarbonate is not the sole treatment.',
      questionType: 'First priority — fictional diabetic ketoacidosis',
      whatItSeeks:
        'The order of operations in DKA: fluid, then insulin, and do not forget potassium.',
      pearl:
        'DKA: saline first, insulin infusion second, replace potassium. Do not discharge on sliding-scale subcutaneous insulin.',
      pivotQuote: 'Venous pH is 7.18',
      pivotWhy: 'Acidosis plus ketones and hyperglycemia defines DKA in this vignette.',
      noiseQuote: 'breathing deeply',
    }),
  ],
};

function cycleQuestions(pool: QuestionData[], quantity: number): QuestionData[] {
  const safeQty = Math.min(Math.max(Number(quantity) || 3, 1), 15);
  if (pool.length === 0) return [];
  const result: QuestionData[] = [];
  for (let i = 0; i < safeQty; i++) {
    result.push(pool[i % pool.length]);
  }
  return result;
}

export function getDemoQuestions(specialty: string, quantity: number): QuestionData[] {
  const primary = DEMO_QUESTION_BANK[specialty] || [];
  const rest = Object.entries(DEMO_QUESTION_BANK)
    .filter(([key]) => key !== specialty)
    .flatMap(([, list]) => list);
  return cycleQuestions([...primary, ...rest], quantity);
}

export function getDemoMultiSpecialtyQuestions(
  specialties: string[],
  quantity: number
): QuestionData[] {
  const valid =
    specialties && specialties.length > 0
      ? specialties
      : Object.keys(DEMO_QUESTION_BANK);
  const pools = valid
    .map((name) => DEMO_QUESTION_BANK[name] || [])
    .filter((pool) => pool.length > 0);

  const interleaved: QuestionData[] = [];
  const maxLen = pools.reduce((max, pool) => Math.max(max, pool.length), 0);
  for (let depth = 0; depth < maxLen; depth++) {
    for (const pool of pools) {
      if (pool[depth]) interleaved.push(pool[depth]);
    }
  }

  const leftovers = Object.entries(DEMO_QUESTION_BANK)
    .filter(([key]) => !valid.includes(key))
    .flatMap(([, list]) => list);

  return cycleQuestions([...interleaved, ...leftovers], quantity);
}
