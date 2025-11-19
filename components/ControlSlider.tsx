import React, { useState, useEffect } from 'react';

interface ControlSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}

export const ControlSlider: React.FC<ControlSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}) => {
  // Local state to allow for flexible typing (e.g. deleting all numbers temporarily)
  // without the parent state immediately forcing it back.
  const [inputValue, setInputValue] = useState(value.toString());

  useEffect(() => {
    // Sync with parent prop changes (e.g. when preset is clicked or AI generates)
    // Avoid syncing if the difference is just due to typing (e.g. "1." vs 1)
    if (parseFloat(inputValue) !== value) {
      setInputValue(value.toString());
    }
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    setInputValue(rawVal);
    
    const numVal = parseFloat(rawVal);
    if (!isNaN(numVal)) {
      onChange(numVal);
    }
  };

  const handleBlur = () => {
    // On blur, if invalid, reset to current valid value
    if (isNaN(parseFloat(inputValue))) {
      setInputValue(value.toString());
    }
  };

  return (
    <div className="flex flex-col gap-1 mb-3 group">
      <div className="flex justify-between items-end text-xs uppercase text-retro-dim font-bold tracking-wider">
        <label className="group-hover:text-retro-text transition-colors mb-1">{label}</label>
        <div className="flex items-center bg-retro-input border border-retro-dim/50 rounded px-2 py-0.5 focus-within:border-retro-secondary transition-colors">
            <input
                type="number"
                min={min}
                max={max}
                step={step}
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleBlur}
                className="w-16 bg-transparent text-right text-retro-secondary focus:outline-none font-mono text-sm"
            />
            <span className="text-retro-dim ml-1 text-[10px] select-none">{unit}</span>
        </div>
      </div>
      <div className="relative h-6 flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full z-10"
        />
      </div>
    </div>
  );
};