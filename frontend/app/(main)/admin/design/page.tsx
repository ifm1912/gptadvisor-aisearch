"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DesignManager } from "@/components/admin/design/DesignManager";

export default function AdminDesignPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Gestionar Diseño
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Personaliza la apariencia de la aplicación.
          </p>
        </div>
      </div>

      <DesignManager />
    </div>
  );
}
