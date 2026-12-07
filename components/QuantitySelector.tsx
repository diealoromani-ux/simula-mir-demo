import React from 'react';

interface QuantitySelectorProps {
  selectedQuantity: number | null;
  onSelectQuantity: (quantity: number) => void;
}

const quantities = [1, 3, 5, 10];

const QuantitySelector: React.FC<QuantitySelectorProps> = ({
  selectedQuantity,
  onSelectQuantity,
}) => {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-slate-700 block">
        2. Nº Preguntas
      </label>
      <div className="grid grid-cols-4 gap-1.5">
        {quantities.map((count) => {
          const isSelected = selectedQuantity === count;
          return (
            <button
              key={count}
              type="button"
              onClick={() => onSelectQuantity(count)}
              className={`py-1.5 px-3 rounded-xl border font-mono text-xs font-bold transition-all duration-150 cursor-pointer text-center ${
                isSelected
                  ? 'bg-sky-200/90 text-sky-950 border-sky-400 ring-2 ring-sky-200'
                  : 'bg-sky-50/60 text-slate-700 border-sky-200/70 hover:bg-sky-100/60'
              }`}
            >
              {count}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuantitySelector;
