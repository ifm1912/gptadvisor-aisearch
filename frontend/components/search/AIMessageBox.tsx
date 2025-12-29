"use client";

import React from "react";
import { MessageSquare, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearchStore } from "@/lib/store";

interface AIMessageBoxProps {
  className?: string;
}

export function AIMessageBox({ className }: AIMessageBoxProps) {
  const { aiMessage, followUps, setSearchQuery, executeSearch } = useSearchStore();

  const handleFollowUpClick = (followUp: string) => {
    setSearchQuery(followUp);
    executeSearch(followUp);
  };

  if (!aiMessage) return null;

  return (
    <div
      className={cn(
        "w-full p-4 rounded-xl",
        "bg-gradient-to-br from-primary-light/50 to-accent-light/30",
        "border border-primary/10",
        "animate-slide-up",
        className
      )}
    >
      {/* AI Message */}
      <div className="flex gap-3">
        <div className="flex-shrink-0">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <MessageSquare className="h-4 w-4 text-primary" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-text-primary leading-relaxed">
            {aiMessage}
          </p>

          {/* Follow-up Suggestions */}
          {followUps.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {followUps.map((followUp, index) => (
                <button
                  key={index}
                  onClick={() => handleFollowUpClick(followUp)}
                  className={cn(
                    "flex items-center gap-2 w-full text-left",
                    "px-3 py-2 rounded-lg",
                    "text-sm text-text-secondary",
                    "bg-white/50 hover:bg-white",
                    "border border-transparent hover:border-primary/20",
                    "transition-all duration-200",
                    "group"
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
