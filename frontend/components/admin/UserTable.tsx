"use client";

import { useAdminUsers } from "@/lib/hooks/useAdminUsers";
import { Badge } from "@/components/ui/badge";
import { EditUserDialog } from "./EditUserDialog";
import { ResetPasswordDialog } from "./ResetPasswordDialog";
import { DeleteUserConfirmation } from "./DeleteUserConfirmation";
import { useAuthStore } from "@/lib/stores/auth-store";

export function UserTable() {
  const { data: users, isLoading, error } = useAdminUsers();
  const currentUser = useAuthStore((s) => s.user);

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-white p-8 text-center text-gray-500">
        Cargando usuarios...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border bg-white p-8 text-center text-red-500">
        Error al cargar usuarios
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="rounded-lg border bg-white p-8 text-center text-gray-500">
        No hay usuarios
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-gray-50 text-left text-xs font-medium uppercase text-gray-500">
            <th className="px-4 py-3">Usuario</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Rol</th>
            <th className="px-4 py-3">Creado</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b last:border-b-0 hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">
                {user.username}
                {currentUser?.id === user.id && (
                  <span className="ml-2 text-xs text-gray-400">(tú)</span>
                )}
              </td>
              <td className="px-4 py-3 text-gray-600">{user.email}</td>
              <td className="px-4 py-3">
                <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                  {user.role}
                </Badge>
              </td>
              <td className="px-4 py-3 text-gray-500">
                {new Date(user.createdAt).toLocaleString("es-ES", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <EditUserDialog user={user} />
                  <ResetPasswordDialog user={user} />
                  {currentUser?.id !== user.id && (
                    <DeleteUserConfirmation user={user} />
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
