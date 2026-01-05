"use client";

import React from "react";
import { MessageSquare, ChevronRight, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";
import { useNLSearch } from "@/lib/hooks";

interface AIMessageBoxProps {
  className?: string;
}

export function AIMessageBox({ className }: AIMessageBoxProps) {
  const { aiMessage, followUps, setAIMessage, setFollowUps } = useSearchStore();
  const { searchNL, isSearching } = useNLSearch();

  const handleFollowUpClick = (followUp: string) => {
    searchNL(followUp);
  };

  const handleDismiss = () => {
    setAIMessage(null);
    setFollowUps([]);
  };

  if (!aiMessage) return null;

  return (
    <div
      className={cn(
        "w-full p-4 rounded-xl",
        "bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10",
        "border border-primary/20",
        "animate-slide-up",
        "relative",
        className
      )}
    >
      {/* Dismiss button */}
      <button
        onClick={handleDismiss}
        className="absolute top-2 right-2 p-1.5 rounded-lg hover:bg-primary/10 transition-colors"
        aria-label="Cerrar mensaje"
      >
        <X className="h-4 w-4 text-text-muted hover:text-text-primary" />
      </button>

      {/* AI Message */}
      <div className="flex gap-3 pr-6">
        <div className="flex-shrink-0">
          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
            {isSearching ? (
              <Loader2 className="h-4 w-4 text-primary animate-spin" />
            ) : (
              <MessageSquare className="h-4 w-4 text-primary" />
            )}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-text-primary leading-relaxed">
            {aiMessage}
          </p>

          {/* Follow-up Suggestions */}
          {followUps.length > 0 && !isSearching && (
            <div className="mt-3 space-y-1.5">
              {followUps.map((followUp, index) => (
                <button
                  key={index}
                  onClick={() => handleFollowUpClick(followUp)}
                  disabled={isSearching}
                  className={cn(
                    "flex items-center gap-2 w-full text-left",
                    "px-3 py-2 rounded-lg",
                    "text-sm text-text-secondary",
                    "bg-white/60 hover:bg-white",
                    "border border-transparent hover:border-primary/20",
                    "transition-all duration-200",
                    "group",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  <ChevronRight className="h-3 w-3 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="group-hover:text-primary transition-colors">
                    {followUp}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
