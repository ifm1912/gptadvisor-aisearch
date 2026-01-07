"use client";

import React from "react";
import { AlertTriangle, Info, AlertCircle, CheckCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export type ConfirmationVariant = "warning" | "info" | "danger" | "success";

export interface ConfirmationBannerProps {
  /** Main message to display */
  message: string;
  /** Optional description for more context */
  description?: string;
  /** Visual variant of the banner */
  variant?: ConfirmationVariant;
  /** Text for confirm button */
  confirmText?: string;
  /** Text for cancel button */
  cancelText?: string;
  /** Called when user confirms */
  onConfirm: () => void;
  /** Called when user cancels */
  onCancel: () => void;
  /** Whether the banner is visible */
  open?: boolean;
  /** Optional className for customization */
  className?: string;
  /** Size variant */
  size?: "sm" | "md";
}

const variantStyles: Record<
  ConfirmationVariant,
  {
    container: string;
    icon: string;
    iconBg: string;
    confirmButton: string;
  }
> = {
  warning: {
    container: "bg-amber-50 border-amber-200",
    icon: "text-amber-600",
    iconBg: "bg-amber-100",
    confirmButton: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  info: {
    container: "bg-blue-50 border-blue-200",
    icon: "text-blue-600",
    iconBg: "bg-blue-100",
    confirmButton: "bg-blue-600 hover:bg-blue-700 text-white",
  },
  danger: {
    container: "bg-red-50 border-red-200",
    icon: "text-red-600",
    iconBg: "bg-red-100",
    confirmButton: "bg-red-600 hover:bg-red-700 text-white",
  },
  success: {
    container: "bg-emerald-50 border-emerald-200",
    icon: "text-emerald-600",
    iconBg: "bg-emerald-100",
    confirmButton: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
};

const variantIcons: Record<ConfirmationVariant, React.ElementType> = {
  warning: AlertTriangle,
  info: Info,
  danger: AlertCircle,
  success: CheckCircle,
};

export function ConfirmationBanner({
  message,
  description,
  variant = "warning",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
  open = true,
  className,
  size = "md",
}: ConfirmationBannerProps) {
  if (!open) return null;

  const styles = variantStyles[variant];
  const Icon = variantIcons[variant];
  const isSmall = size === "sm";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border",
        "animate-in fade-in slide-in-from-top-2 duration-200",
        styles.container,
        className
      )}
    >
      <div className={cn("flex items-start gap-3", isSmall ? "p-3" : "p-4")}>
        {/* Icon */}
        <div
          className={cn(
            "shrink-0 rounded-full flex items-center justify-center",
            styles.iconBg,
            isSmall ? "w-7 h-7" : "w-9 h-9"
          )}
        >
          <Icon className={cn(styles.icon, isSmall ? "h-4 w-4" : "h-5 w-5")} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "font-medium text-gray-900",
              isSmall ? "text-sm" : "text-sm"
            )}
          >
            {message}
          </p>
          {description && (
            <p
              className={cn(
                "text-gray-600 mt-0.5",
                isSmall ? "text-xs" : "text-sm"
              )}
            >
              {description}
            </p>
          )}

          {/* Actions */}
          <div className={cn("flex items-center gap-2", isSmall ? "mt-2" : "mt-3")}>
            <Button
              size="sm"
              className={cn(
                styles.confirmButton,
                isSmall ? "h-7 text-xs px-3" : "h-8 text-sm px-4"
              )}
              onClick={onConfirm}
            >
              {confirmText}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "text-gray-600 hover:text-gray-900 hover:bg-gray-100",
                isSmall ? "h-7 text-xs px-3" : "h-8 text-sm px-4"
              )}
              onClick={onCancel}
            >
              {cancelText}
            </Button>
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={onCancel}
          className={cn(
            "shrink-0 rounded-full p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors",
            isSmall ? "-mt-0.5 -mr-1" : "-mt-1 -mr-1"
          )}
        >
          <X className={cn(isSmall ? "h-3.5 w-3.5" : "h-4 w-4")} />
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Hook for easier state management
// ============================================================================

export interface UseConfirmationOptions {
  onConfirm: () => void;
  onCancel?: () => void;
}

export function useConfirmation({ onConfirm, onCancel }: UseConfirmationOptions) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [pendingAction, setPendingAction] = React.useState<(() => void) | null>(null);

  const requestConfirmation = React.useCallback((action?: () => void) => {
    if (action) {
      setPendingAction(() => action);
    }
    setIsOpen(true);
  }, []);

  const confirm = React.useCallback(() => {
    setIsOpen(false);
    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
    } else {
      onConfirm();
    }
  }, [onConfirm, pendingAction]);

  const cancel = React.useCallback(() => {
    setIsOpen(false);
    setPendingAction(null);
    onCancel?.();
  }, [onCancel]);

  return {
    isOpen,
    requestConfirmation,
    confirm,
    cancel,
  };
}
