"use client";

import Link from "next/link";
import { Users, Palette, ListChecks } from "lucide-react";

const adminSections = [
  {
    title: "Usuarios",
    description: "Gestiona los usuarios que tienen acceso al sistema.",
    href: "/admin/users",
    icon: Users,
  },
  {
    title: "Diseño",
    description: "Personaliza colores, logo y favicon de la aplicación.",
    href: "/admin/design",
    icon: Palette,
  },
  {
    title: "Listas Destacadas",
    description: "Gestiona las listas destacadas y los fondos incluidos.",
    href: "/admin/focus-lists",
    icon: ListChecks,
  },
];

export default function AdminPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Administración
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Panel de administración del sistema.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {adminSections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group rounded-xl border border-gray-200 bg-white p-6 transition-all hover:border-gray-300 hover:shadow-md"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <section.icon className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 group-hover:text-primary">
              {section.title}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {section.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
