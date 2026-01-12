"use client";

import React from "react";
import Image from "next/image";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface HeaderProps {
  className?: string;
}

export function Header({ className }: HeaderProps) {
  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-40 h-14",
        "flex items-center justify-between px-4 lg:px-6",
        "bg-transparent",
        className
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center justify-center ml-4">
        <div className="relative h-8 w-36 flex-shrink-0">
          <Image
            src="/img/santander-logo.png"
            alt="Santander"
            fill
            className="object-contain object-left"
            priority
          />
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2">
        <TooltipProvider delayDuration={300}>
          {/* Notifications */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5 text-text-secondary" />
                <span className="absolute top-2 right-2 h-2 w-2 bg-primary rounded-full animate-pulse" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Notificaciones</p>
            </TooltipContent>
          </Tooltip>

          {/* User Avatar */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent"
              >
                <span className="text-sm font-semibold text-white">DA</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Mi cuenta</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </header>
  );
}
