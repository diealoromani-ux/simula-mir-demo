import React from 'react';
import {
  Stethoscope,
  HeartPulse,
  Scissors,
  Baby,
  Activity,
  Brain,
  Users,
  Heart,
} from 'lucide-react';
import { Specialty } from '../types';

interface SpecialtySelectorProps {
  selectedSpecialty: Specialty | null;
  onSelectSpecialty: (specialty: Specialty) => void;
}

const specialtyConfig = [
  { id: Specialty.INTERNAL_MEDICINE, short: 'M. Interna', icon: Stethoscope, tint: 'bg-sky-50 border-sky-200 text-sky-900' },
  { id: Specialty.CARDIOLOGY, short: 'Cardio / Neumo', icon: HeartPulse, tint: 'bg-rose-50 border-rose-200 text-rose-900' },
  { id: Specialty.DIGESTIVE_SURGERY, short: 'Digestivo / Cir.', icon: Scissors, tint: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  { id: Specialty.PEDIATRICS, short: 'Pediatría', icon: Baby, tint: 'bg-amber-50 border-amber-200 text-amber-900' },
  { id: Specialty.GYNECOLOGY, short: 'Gine / Obst.', icon: Heart, tint: 'bg-pink-50 border-pink-200 text-pink-900' },
  { id: Specialty.NEUROLOGY, short: 'Neurología', icon: Activity, tint: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
  { id: Specialty.PSYCHIATRY, short: 'Psiquiatría', icon: Brain, tint: 'bg-violet-50 border-violet-200 text-violet-900' },
  { id: Specialty.FAMILY_MEDICINE, short: 'Familia / Urg.', icon: Users, tint: 'bg-teal-50 border-teal-200 text-teal-900' },
];

const SpecialtySelector: React.FC<SpecialtySelectorProps> = ({
  selectedSpecialty,
  onSelectSpecialty,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700">
          1. Especialidad
        </label>
        {selectedSpecialty && (
          <span className="text-[11px] text-indigo-700 font-semibold truncate max-w-[180px]">
            {selectedSpecialty}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {specialtyConfig.map(({ id, short, icon: Icon, tint }) => {
          const isSelected = selectedSpecialty === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectSpecialty(id)}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all duration-150 flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? 'border-indigo-400 bg-indigo-200/80 text-indigo-950 ring-2 ring-indigo-300/60 shadow-2xs'
                  : `${tint} hover:brightness-97`
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs font-bold truncate">{short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SpecialtySelector;
