"use client";

import React from "react";
import Image from "next/image";
import { Search, Bell, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
        "fixed top-0 left-0 right-0 z-40 h-16",
        "flex items-center justify-between px-4 lg:px-6",
        "bg-transparent",
        className
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center gap-3">
        <div className="relative w-10 h-10 flex-shrink-0">
          <Image
            src="/img/Logo square.png"
            alt="GPTadvisor"
            fill
            className="object-contain"
            priority
          />
        </div>
        <span className="hidden sm:block text-xl font-bold text-text-primary tracking-tight">
          GPT<span className="font-normal">advisor</span>
        </span>
      </div>

      {/* Center Search (Decorative) */}
      <div className="hidden md:flex flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <Input
            type="text"
            placeholder="Buscar..."
            className="pl-10 h-9 bg-background-sidebar border-transparent focus:border-border-light focus:bg-white"
            readOnly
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
