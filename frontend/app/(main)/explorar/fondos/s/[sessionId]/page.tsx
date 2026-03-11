"use client";

import { useParams } from "next/navigation";
import { BuscadorFondos } from "@/components/myinvestor/BuscadorFondos";
import { useSearchSession } from "@/lib/hooks/useSearchSession";

export default function SearchSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { isLoaded } = useSearchSession(sessionId);

  if (!isLoaded) {
    return (
      <div className="h-96 animate-pulse bg-gray-100 rounded-xl" />
    );
  }

  return <BuscadorFondos />;
}
