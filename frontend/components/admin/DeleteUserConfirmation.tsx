"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDeleteUser } from "@/lib/hooks/useAdminUsers";
import type { User } from "@/types/auth";

export function DeleteUserConfirmation({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const deleteUser = useDeleteUser();

  const handleDelete = async () => {
    try {
      await deleteUser.mutateAsync(user.id);
      setOpen(false);
    } catch {
      // Error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" title="Eliminar" className="text-negative hover:text-negative">
          <Trash2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Eliminar usuario</DialogTitle>
          <DialogDescription>
            ¿Estás seguro de que quieres eliminar al usuario{" "}
            <strong>{user.username}</strong>? Esta acción no se puede deshacer.
          </DialogDescription>
        </DialogHeader>

        {deleteUser.error && (
          <div className="mx-6 rounded-lg bg-negative/10 px-3 py-2.5 text-sm text-negative">
            {(deleteUser.error as Error).message}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteUser.isPending}
          >
            {deleteUser.isPending ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
