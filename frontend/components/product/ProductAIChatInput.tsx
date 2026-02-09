"use client";

import { useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNLSearch } from "@/lib/hooks";
import { useSearchStore } from "@/lib/store";

interface ProductAIChatInputProps {
  fundName: string;
}

export function ProductAIChatInput({ fundName }: ProductAIChatInputProps) {
  const [query, setQuery] = useState("");
  const { searchNL, isSearching } = useNLSearch();
  const { setUserQuery, setSelectedFundId } = useSearchStore();

  const placeholder = `Pregunta lo que quieras sobre ${fundName}...`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isSearching) {
      // The full query context for the agent
      const fullQuery = `Analiza el fondo ${fundName} y responde: ${query.trim()}`;
      
      // Set the user query in the store, which triggers the search
      setUserQuery(fullQuery);
      
      // Close the product detail modal
      setSelectedFundId(null);
      
      // Execute the search
      searchNL(fullQuery);

      setQuery("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative">
      <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-yellow-500" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        disabled={isSearching}
        className="w-full h-10 pl-9 pr-12 text-sm rounded-lg border border-gray-200 focus:ring-primary focus:border-primary transition-colors"
      />
      <Button
        type="submit"
        size="icon"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 bg-primary rounded-md"
        disabled={!query.trim() || isSearching}
        aria-label="Enviar pregunta"
      >
        <ArrowUp className="h-4 w-4" />
      </Button>
    </form>
  );
}
