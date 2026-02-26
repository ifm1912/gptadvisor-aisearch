"use client";

import { useRef, useState, useCallback } from "react";
import { Upload, AlertCircle, X } from "lucide-react";

interface ImageUploadFieldProps {
  label: string;
  currentSrc?: string | null;
  accept?: string;
  isUploading?: boolean;
  onUpload: (file: File) => void;
  onRemove?: () => void;
  /** Hint text shown below the dropzone (e.g. "Recomendado: 200×40px") */
  hint?: string;
  /** Max file size in KB */
  maxSizeKB?: number;
}

export function ImageUploadField({
  label,
  currentSrc,
  accept = "image/png,image/svg+xml,image/jpeg,image/webp",
  isUploading,
  onUpload,
  onRemove,
  hint,
  maxSizeKB,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndUpload = useCallback(
    (file: File) => {
      setError(null);

      if (!file.type.startsWith("image/")) {
        setError("El archivo debe ser una imagen");
        return;
      }

      if (maxSizeKB && file.size > maxSizeKB * 1024) {
        const label = maxSizeKB >= 1024
          ? `${(maxSizeKB / 1024).toFixed(0)} MB`
          : `${maxSizeKB} KB`;
        setError(`El archivo supera el tamaño máximo (${label})`);
        return;
      }

      onUpload(file);
    },
    [onUpload, maxSizeKB]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) validateAndUpload(file);
    },
    [validateAndUpload]
  );

  const resolvedSrc = currentSrc
    ? currentSrc.startsWith("/static/")
      ? `${process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") ?? ""}${currentSrc}`
      : currentSrc
    : null;

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-700">{label}</label>

      {resolvedSrc && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedSrc}
            alt={label}
            className="h-10 max-w-[160px] object-contain"
          />
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-200 hover:text-red-500"
              title="Eliminar imagen"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 transition-colors ${
          isDragging
            ? "border-primary bg-primary/5"
            : "border-gray-300 hover:border-gray-400"
        }`}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) validateAndUpload(file);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-2 text-sm text-gray-500">
          {isUploading ? (
            <span className="animate-pulse">Subiendo...</span>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              <span>Arrastra o haz click para subir</span>
            </>
          )}
        </div>
      </div>

      {/* Hint with limits */}
      {hint && !error && (
        <p className="text-xs text-gray-400">{hint}</p>
      )}

      {/* Validation error */}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500">
          <AlertCircle className="h-3 w-3 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
