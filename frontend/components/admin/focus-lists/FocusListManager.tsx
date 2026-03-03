"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useFocusLists,
  useFocusListInstruments,
  useAddInstrumentsToFocusList,
  useRemoveInstrumentsFromFocusList,
  useRenameFocusList,
  useDeleteFocusList,
} from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { FocusListSummary } from "@/types/focus-list";

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

function Sidebar({
  lists,
  selectedName,
  onSelect,
  onCreate,
  isCreating,
}: {
  lists: FocusListSummary[];
  selectedName: string | null;
  onSelect: (name: string) => void;
  onCreate: (name: string) => void;
  isCreating: boolean;
}) {
  const { t } = useTranslation();
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");

  const handleCreate = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setNewName("");
    setShowNew(false);
  };

  return (
    <div className="w-72 shrink-0 border-r border-gray-200 flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="font-semibold text-sm text-gray-900">
          {t("focusList.title")}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowNew(true)}
          disabled={isCreating}
        >
          <Plus className="h-4 w-4 mr-1" />
          {t("focusList.create")}
        </Button>
      </div>

      {showNew && (
        <div className="p-3 border-b border-gray-200 space-y-2">
          <Input
            autoFocus
            placeholder={t("focusList.namePlaceholder")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreate();
              if (e.key === "Escape") setShowNew(false);
            }}
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={handleCreate} disabled={!newName.trim() || isCreating}>
              {isCreating && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
              {t("action.add")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowNew(false)}>
              {t("action.close")}
            </Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {lists.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-400">
            <p>{t("focusList.empty")}</p>
            <p className="mt-1">{t("focusList.emptyHint")}</p>
          </div>
        ) : (
          lists.map((list) => (
            <button
              key={list.name}
              onClick={() => onSelect(list.name)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-gray-50",
                selectedName === list.name && "bg-primary/5 border-r-2 border-primary"
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 truncate">{list.name}</div>
                <div className="text-xs text-gray-500">
                  {t("focusList.instrumentCount").replace("{n}", String(list.instrumentCount))}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Detail panel
// ---------------------------------------------------------------------------

function DetailPanel({
  listName,
  onRefresh,
}: {
  listName: string;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const { data: instruments, isLoading } = useFocusListInstruments(listName);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(listName);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const renameMutation = useRenameFocusList();
  const deleteMutation = useDeleteFocusList();
  const removeMutation = useRemoveInstrumentsFromFocusList();

  // Sync local state when listName changes
  if (name !== listName && !editingName) {
    setName(listName);
  }

  const saveName = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== listName) {
      renameMutation.mutate(
        { oldName: listName, newName: trimmed },
        {
          onSuccess: () => {
            onRefresh();
          },
        }
      );
    }
    setEditingName(false);
  };

  const removeInstrument = (instrumentId: string) => {
    removeMutation.mutate({ name: listName, instrumentIds: [instrumentId] });
  };

  const handleDelete = () => {
    deleteMutation.mutate(listName, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        onRefresh();
      },
    });
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-6">
      {/* Name */}
      <div>
        {editingName ? (
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveName();
              if (e.key === "Escape") {
                setName(listName);
                setEditingName(false);
              }
            }}
            className="text-xl font-bold"
          />
        ) : (
          <h2
            className="text-xl font-bold text-gray-900 cursor-pointer hover:text-primary transition-colors"
            onClick={() => setEditingName(true)}
          >
            {listName}
          </h2>
        )}
      </div>

      {/* Instruments Table */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3">
          {t("focusList.instruments")} ({instruments?.length ?? 0})
        </h3>
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : !instruments || instruments.length === 0 ? (
          <p className="text-sm text-gray-400">{t("focusList.noInstruments")}</p>
        ) : (
          <div className="border rounded-lg divide-y">
            {instruments.map((inst) => (
              <div key={inst.instrumentId} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">
                    {inst.name || inst.instrumentId}
                  </div>
                  {inst.isin && (
                    <div className="text-xs text-gray-500 font-mono">{inst.isin}</div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  onClick={() => removeInstrument(inst.instrumentId)}
                  disabled={removeMutation.isPending}
                >
                  {t("focusList.removeInstrument")}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete */}
      <div className="border-t pt-6">
        {showDeleteConfirm ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3">
            <p className="text-sm text-red-800">
              {t("focusList.deleteConfirm").replace("{name}", listName)}
            </p>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                {t("action.delete")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteConfirm(false)}
              >
                {t("filters.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            className="text-red-600 border-red-200 hover:bg-red-50"
            onClick={() => setShowDeleteConfirm(true)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {t("focusList.deleteTitle")}
          </Button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function FocusListManager() {
  const { t } = useTranslation();
  const { data: lists, isLoading, refetch } = useFocusLists();
  const addMutation = useAddInstrumentsToFocusList();
  const [selectedName, setSelectedName] = useState<string | null>(null);

  // Creating a new list = adding a dummy instrument then removing it? No.
  // Actually we just need to add an instrument to a new name — the table auto-creates the list.
  // For "create empty list", we'd need at least one instrument. Let's use the add endpoint
  // with a placeholder approach: we tell the user to add instruments after creating.
  // For now, creating a list with a name just selects it — instruments are added via the product ⭐.
  // But per the plan, let's allow creating by name (which requires at least 1 instrument).
  // We'll handle this by showing the list name in the sidebar even with 0 instruments
  // once we add at least one instrument.

  const handleCreate = (name: string) => {
    // Creating an empty list isn't possible with the table model.
    // We select the name and the user adds instruments via the product page.
    // For UX, we can create by adding a single placeholder, but that's odd.
    // Instead: we just select it — the sidebar shows all lists from the DB.
    // If empty, it won't appear. Let's note this as a known limitation
    // and suggest adding instruments from the product page.
    setSelectedName(name);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-220px)] rounded-xl border border-gray-200 bg-white overflow-hidden">
      <Sidebar
        lists={lists || []}
        selectedName={selectedName}
        onSelect={setSelectedName}
        onCreate={handleCreate}
        isCreating={addMutation.isPending}
      />
      {selectedName ? (
        <DetailPanel
          key={selectedName}
          listName={selectedName}
          onRefresh={() => {
            setSelectedName(null);
            refetch();
          }}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
          {t("focusList.selectDetail")}
        </div>
      )}
    </div>
  );
}
