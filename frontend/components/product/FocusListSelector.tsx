"use client";

import { useState } from "react";
import { Star, Loader2, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useFocusLists,
  useInstrumentFocusLists,
  useAddInstrumentsToFocusList,
  useRemoveInstrumentsFromFocusList,
} from "@/lib/hooks";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface FocusListSelectorProps {
  instrumentId: string;
}

export function FocusListSelector({ instrumentId }: FocusListSelectorProps) {
  const { t } = useTranslation();
  const { data: allLists, isLoading: listsLoading } = useFocusLists();
  const { data: instrumentLists, isLoading: instrLoading } = useInstrumentFocusLists(instrumentId);

  const addMutation = useAddInstrumentsToFocusList();
  const removeMutation = useRemoveInstrumentsFromFocusList();

  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");

  const isInAnyList = (instrumentLists?.length ?? 0) > 0;
  const isLoading = listsLoading || instrLoading;

  const toggle = (listName: string, isChecked: boolean) => {
    if (isChecked) {
      removeMutation.mutate({ name: listName, instrumentIds: [instrumentId] });
    } else {
      addMutation.mutate({ name: listName, instrumentIds: [instrumentId] });
    }
  };

  const createAndAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    addMutation.mutate(
      { name: trimmed, instrumentIds: [instrumentId] },
      { onSuccess: () => setNewName("") }
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label={t("focusList.addToList")}
        >
          <Star
            className={cn(
              "h-4 w-4 transition-colors",
              isInAnyList && "fill-yellow-400 text-yellow-400"
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="end">
        <div className="p-3 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-900">
            {t("focusList.addToList")}
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="max-h-52 overflow-y-auto">
            {allLists?.map((list) => {
              const isChecked = instrumentLists?.includes(list.name) ?? false;
              return (
                <label
                  key={list.name}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm"
                >
                  <div className={cn(
                    "h-4 w-4 rounded border flex items-center justify-center shrink-0",
                    isChecked
                      ? "bg-primary border-primary text-white"
                      : "border-gray-300"
                  )}>
                    {isChecked && <Check className="h-3 w-3" />}
                  </div>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggle(list.name, isChecked)}
                    className="sr-only"
                  />
                  <span className="truncate text-gray-700">{list.name}</span>
                  <span className="text-xs text-gray-400 ml-auto shrink-0">
                    {list.instrumentCount}
                  </span>
                </label>
              );
            })}

            {(!allLists || allLists.length === 0) && (
              <div className="px-3 py-4 text-xs text-center text-gray-400">
                {t("focusList.empty")}
              </div>
            )}
          </div>
        )}

        {/* Create new inline */}
        <div className="border-t border-gray-100 p-2 flex gap-1.5">
          <Input
            placeholder={t("focusList.newListName")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") createAndAdd();
            }}
            className="h-8 text-sm"
          />
          <Button
            size="sm"
            variant="ghost"
            className="shrink-0 h-8 w-8 p-0"
            onClick={createAndAdd}
            disabled={!newName.trim() || addMutation.isPending}
          >
            {addMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
