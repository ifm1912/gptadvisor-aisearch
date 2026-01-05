"use client";

import React from "react";
import { Input } from "@/components/ui/input";

interface DateValueInputProps {
  value: any;
  onChange: (value: string) => void;
}

export function DateValueInput({
  value,
  onChange,
}: DateValueInputProps) {
  return (
    <Input
      type="date"
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 text-sm w-40"
    />
  );
}
