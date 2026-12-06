import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

interface ControlSwitchRowProps {
  id: string;
  label: string;
  description: string;
  subsection?: string;
  checked: boolean;
  onToggle: (nextValue: boolean) => void;
  disabled?: boolean;
  extraControl?: React.ReactNode;
}

export const ControlSwitchRow: React.FC<ControlSwitchRowProps> = ({
  id,
  label,
  description,
  subsection,
  checked,
  onToggle,
  disabled = false,
  extraControl,
}) => {
  return (
    <div className="py-3.5 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          {subsection && (
            <span className="text-[11px] font-semibold text-[#082240]/70">
              {subsection} ·
            </span>
          )}
          <label
            htmlFor={id}
            className="text-xs sm:text-[13px] font-bold text-[#082240] cursor-pointer"
          >
            {label}
          </label>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${
              checked
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {checked ? (
              <CheckCircle2 className="w-3 h-3 shrink-0" />
            ) : (
              <XCircle className="w-3 h-3 shrink-0" />
            )}
            <span>{checked ? 'Activé' : 'Désactivé'}</span>
          </span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
        {extraControl && <div className="pt-1.5">{extraControl}</div>}
      </div>

      <div className="flex items-center justify-end shrink-0">
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onToggle(!checked)}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C00] disabled:opacity-50 ${
            checked ? 'bg-emerald-600' : 'bg-slate-300'
          }`}
        >
          <span className="sr-only">{label}</span>
          <span
            aria-hidden="true"
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150 ${
              checked ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
    </div>
  );
};
