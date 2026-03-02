"use client";

import { Check, Plus } from "lucide-react";
import type { BrandProfile } from "@/types/admin";
import { useTranslation } from "@/lib/i18n";

interface ProfileListProps {
  profiles: BrandProfile[];
  activeProfileId: string;
  selectedProfileId: string | null;
  onSelect: (id: string) => void;
  onCreateClick: () => void;
}

export function ProfileList({
  profiles,
  activeProfileId,
  selectedProfileId,
  onSelect,
  onCreateClick,
}: ProfileListProps) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
          {t("admin.profiles")}
        </h3>
        <button
          type="button"
          onClick={onCreateClick}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          <Plus className="h-3.5 w-3.5" />
          {t("admin.new")}
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        {profiles.map((profile) => {
          const isActive = profile.id === activeProfileId;
          const isSelected = profile.id === selectedProfileId;

          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelect(profile.id)}
              className={`relative flex min-w-[140px] flex-col items-start gap-2 rounded-lg border-2 p-3 text-left transition-all ${
                isSelected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
              }`}
            >
              <span className="text-sm font-medium text-gray-900">
                {profile.name}
              </span>

              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block h-4 w-4 rounded-full border border-gray-200"
                  style={{ backgroundColor: profile.primaryColor }}
                />
                <span
                  className="inline-block h-4 w-4 rounded-full border border-gray-200"
                  style={{ backgroundColor: profile.secondaryColor }}
                />
              </div>

              {isActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-green-700">
                  <Check className="h-3 w-3" />
                  {t("admin.active")}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
