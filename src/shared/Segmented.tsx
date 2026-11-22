import type { LucideIcon } from "lucide-react";

/** One choice in a `Segmented` control: its value, label and optional icon. */
export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}

/** A compact radio group drawn as joined buttons, for a small fixed set of choices. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => (
        <button
          key={optionValue}
          type="button"
          role="radio"
          aria-checked={optionValue === value}
          className={`segment${optionValue === value ? " selected" : ""}`}
          onClick={() => onChange(optionValue)}
        >
          {Icon && <Icon size={14} strokeWidth={1.75} />}
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
