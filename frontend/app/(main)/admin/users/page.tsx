"use client";

import { UserTable } from "@/components/admin/UserTable";
import { CreateUserDialog } from "@/components/admin/CreateUserDialog";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Gestión de usuarios
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Administra los usuarios que tienen acceso al sistema.
          </p>
        </div>
        <CreateUserDialog />
      </div>
      <UserTable />
    </div>
  );
}
