"use client";

import { useRef } from "react";

interface ColorPickerFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

export function ColorPickerField({ label, value, onChange }: ColorPickerFieldProps) {
  const pickerRef = useRef<HTMLInputElement>(null);

  const handleHexInput = (text: string) => {
    const cleaned = text.startsWith("#") ? text : `#${text}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) {
      onChange(cleaned.toUpperCase());
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="h-10 w-10 shrink-0 rounded-lg border border-gray-300 shadow-sm transition-shadow hover:shadow-md"
          style={{ backgroundColor: value }}
          onClick={() => pickerRef.current?.click()}
          aria-label={`Seleccionar ${label.toLowerCase()}`}
        />
        <input
          ref={pickerRef}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="sr-only"
          tabIndex={-1}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => handleHexInput(e.target.value)}
          maxLength={7}
          className="h-10 w-28 rounded-lg border border-gray-300 px-3 text-sm font-mono text-gray-900 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          placeholder="#000000"
        />
      </div>
    </div>
  );
}
