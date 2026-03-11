"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { generateId } from "@/lib/utils";

export default function BuscadorRoute() {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/explorar/fondos/s/${generateId()}`);
  }, [router]);

  return null;
}
