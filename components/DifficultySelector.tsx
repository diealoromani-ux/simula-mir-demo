import React from 'react';
import { Difficulty, QuestionFocusFilter } from '../types';

interface DifficultySelectorProps {
  selectedDifficulty: Difficulty;
  onSelectDifficulty: (difficulty: Difficulty) => void;
  selectedFocus: QuestionFocusFilter;
  onSelectFocus: (focus: QuestionFocusFilter) => void;
}

const difficulties = [
  { id: Difficulty.TRAINING, short: 'Estándar' },
  { id: Difficulty.ADVANCED, short: 'Complejo' },
  { id: Difficulty.RANDOM, short: 'Mixto' },
];

const focusOptions = [
  { id: QuestionFocusFilter.ALL, short: 'Todos los tipos' },
  { id: QuestionFocusFilter.DIAGNOSIS, short: 'Diagnóstico' },
  { id: QuestionFocusFilter.MANAGEMENT, short: 'Actitud / Tratamiento' },
  { id: QuestionFocusFilter.DIAGNOSTIC_TEST, short: 'Prueba elección' },
  { id: QuestionFocusFilter.PATHOPHYSIOLOGY, short: 'Fisiopat. / FALSA' },
];

const DifficultySelector: React.FC<DifficultySelectorProps> = ({
  selectedDifficulty,
  onSelectDifficulty,
  selectedFocus,
  onSelectFocus,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-700 block">
          3. Nivel MIR
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {difficulties.map(({ id, short }) => {
            const isSelected = selectedDifficulty === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDifficulty(id)}
                className={`py-1.5 px-2 rounded-xl border text-xs font-bold transition-all duration-150 cursor-pointer text-center truncate ${
                  isSelected
                    ? 'border-violet-400 bg-violet-200/80 text-violet-950 ring-2 ring-violet-200'
                    : 'border-violet-200/70 bg-violet-50/50 text-slate-700 hover:bg-violet-100/60'
                }`}
              >
                {short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-700 block">
          4. Tipo de Pregunta
        </label>
        <select
          value={selectedFocus}
          onChange={(e) => onSelectFocus(e.target.value as QuestionFocusFilter)}
          className="w-full py-1.5 px-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-400 focus:bg-white cursor-pointer"
        >
          {focusOptions.map(({ id, short }) => (
            <option key={id} value={id}>
              {short} — {id}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default DifficultySelector;
