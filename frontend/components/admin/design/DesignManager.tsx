"use client";

import { useState, useEffect } from "react";
import { Save, Loader2, Zap, Trash2, Type } from "lucide-react";
import {
  useAdminProfiles,
  useCreateProfile,
  useUpdateProfile,
  useDeleteProfile,
  useActivateProfile,
  useUploadProfileLogo,
  useUploadProfileFavicon,
} from "@/lib/hooks";
import { useBrand } from "@/lib/brand/useBrand";
import type { BrandSeed } from "@/lib/brand/types";
import type { BrandProfile } from "@/types/admin";
import { ColorPickerField } from "./ColorPickerField";
import { ImageUploadField } from "./ImageUploadField";
import { ColorScalePreview } from "./ColorScalePreview";
import { BrandPreviewCard } from "./BrandPreviewCard";
import { ProfileList } from "./ProfileList";
import { ProfileCreateDialog } from "./ProfileCreateDialog";
import { DeleteProfileDialog } from "./DeleteProfileDialog";
import { useTranslation } from "@/lib/i18n";

export function DesignManager() {
  const { t } = useTranslation();
  const { data: profilesData, isLoading } = useAdminProfiles();
  const createProfile = useCreateProfile();
  const updateProfile = useUpdateProfile();
  const deleteProfile = useDeleteProfile();
  const activateProfile = useActivateProfile();
  const uploadLogo = useUploadProfileLogo();
  const uploadFavicon = useUploadProfileFavicon();
  const { applyCustomSeed, config: currentConfig } = useBrand();

  // UI state
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  // Form state
  const [primaryColor, setPrimaryColor] = useState("#EC0000");
  const [secondaryColor, setSecondaryColor] = useState("#374151");
  const [logo, setLogo] = useState<{ src: string; width: number; height: number } | null>(null);
  const [favicon, setFavicon] = useState<string | null>(null);
  const [entity, setEntity] = useState("");
  const [lang, setLang] = useState("es");
  const [fontDisplay, setFontDisplay] = useState("");
  const [fontBody, setFontBody] = useState("");
  const [googleFontsUrl, setGoogleFontsUrl] = useState("");
  const [useCustomFonts, setUseCustomFonts] = useState(false);

  // Select first profile on load
  useEffect(() => {
    if (profilesData && !selectedProfileId) {
      setSelectedProfileId(profilesData.activeProfileId);
    }
  }, [profilesData, selectedProfileId]);

  // Load selected profile data into form
  const selectedProfile = profilesData?.profiles.find(
    (p) => p.id === selectedProfileId
  );

  useEffect(() => {
    if (selectedProfile) {
      setPrimaryColor(selectedProfile.primaryColor);
      setSecondaryColor(selectedProfile.secondaryColor);
      setLogo(selectedProfile.logo ?? null);
      setFavicon(selectedProfile.favicon ?? null);
      setEntity(selectedProfile.entity ?? "");
      setLang(selectedProfile.lang ?? "es");
      setFontDisplay(selectedProfile.fonts?.display?.[0] ?? "");
      setFontBody(selectedProfile.fonts?.body?.[0] ?? "");
      setGoogleFontsUrl(selectedProfile.fonts?.googleFontsUrl ?? "");
      setUseCustomFonts(!!selectedProfile.fonts);
    }
  }, [selectedProfile]);

  const handleSelectProfile = (id: string) => {
    setSelectedProfileId(id);
  };

  const handleCreateProfile = async (data: {
    name: string;
    primaryColor: string;
    secondaryColor: string;
    entity?: string;
    lang?: string;
  }) => {
    const created = await createProfile.mutateAsync(data);
    setSelectedProfileId(created.id);
    setCreateDialogOpen(false);
  };

  const handleUploadLogo = async (file: File) => {
    if (!selectedProfileId) return;
    const result = await uploadLogo.mutateAsync({
      profileId: selectedProfileId,
      file,
    });
    setLogo({ src: result.src, width: result.width, height: result.height });
  };

  const handleUploadFavicon = async (file: File) => {
    if (!selectedProfileId) return;
    const result = await uploadFavicon.mutateAsync({
      profileId: selectedProfileId,
      file,
    });
    setFavicon(result.src);
  };

  const handleSave = async () => {
    if (!selectedProfileId) return;

    const fontsPayload = fontDisplay.trim() && fontBody.trim() && googleFontsUrl.trim()
      ? {
          display: [fontDisplay.trim(), "system-ui", "sans-serif"],
          body: [fontBody.trim(), "system-ui", "sans-serif"],
          googleFontsUrl: googleFontsUrl.trim(),
        }
      : null;

    await updateProfile.mutateAsync({
      id: selectedProfileId,
      data: {
        primaryColor,
        secondaryColor,
        logo,
        favicon,
        entity: entity || null,
        lang,
        fonts: fontsPayload,
      },
    });

    // If this is the active profile, apply to live UI
    if (profilesData && selectedProfileId === profilesData.activeProfileId) {
      applyLiveTheme();
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleActivate = async () => {
    if (!selectedProfileId) return;
    await activateProfile.mutateAsync(selectedProfileId);
    applyLiveTheme();
  };

  const handleDelete = async () => {
    if (!selectedProfileId) return;
    await deleteProfile.mutateAsync(selectedProfileId);
    setDeleteDialogOpen(false);
    // Select active profile after deletion
    if (profilesData) {
      setSelectedProfileId(profilesData.activeProfileId);
    }
  };

  const applyLiveTheme = () => {
    const seed: BrandSeed = {
      id: selectedProfileId || "custom",
      name: selectedProfile?.name || "Custom",
      primaryColor,
      secondaryColor,
      logo: logo
        ? { ...logo, alt: currentConfig.name }
        : currentConfig.assets.logo,
      favicon: favicon || currentConfig.assets.icon,
      lang,
      fonts: fontDisplay.trim() && fontBody.trim() && googleFontsUrl.trim()
        ? {
            display: [fontDisplay.trim(), "system-ui", "sans-serif"],
            body: [fontBody.trim(), "system-ui", "sans-serif"],
            googleFontsUrl: googleFontsUrl.trim(),
          }
        : undefined,
    };
    applyCustomSeed(seed);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  const isActiveProfile =
    profilesData && selectedProfileId === profilesData.activeProfileId;

  return (
    <div className="space-y-6">
      {/* Profile list */}
      {profilesData && (
        <ProfileList
          profiles={profilesData.profiles}
          activeProfileId={profilesData.activeProfileId}
          selectedProfileId={selectedProfileId}
          onSelect={handleSelectProfile}
          onCreateClick={() => setCreateDialogOpen(true)}
        />
      )}

      {selectedProfile && (
        <>
          {/* Editing header */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            {t("admin.editing")}{" "}
            <span className="font-semibold text-gray-900">
              &ldquo;{selectedProfile.name}&rdquo;
            </span>
          </div>

          {/* Entity */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t("admin.entity")}
            </h3>
            <div className="max-w-sm">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("admin.entityName")}
              </label>
              <input
                type="text"
                value={entity}
                onChange={(e) => setEntity(e.target.value)}
                placeholder={t("admin.entityPlaceholder")}
                maxLength={100}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <p className="mt-1 text-xs text-gray-400">
                {t("admin.entityHint")}
              </p>
            </div>
            <div className="mt-4 max-w-sm">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("admin.agentLang")}
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="es">{t("admin.langEs")}</option>
                <option value="en">{t("admin.langEn")}</option>
              </select>
              <p className="mt-1 text-xs text-gray-400">
                {t("admin.langHint")}
              </p>
            </div>
          </div>

          {/* Colors */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t("admin.colors")}
            </h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <ColorPickerField
                label={t("admin.primaryColor")}
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ColorPickerField
                label={t("admin.secondaryColor")}
                value={secondaryColor}
                onChange={setSecondaryColor}
              />
            </div>
          </div>

          {/* Color scale */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <ColorScalePreview
              primaryColor={primaryColor}
              secondaryColor={secondaryColor}
            />
          </div>

          {/* Fonts */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t("admin.fonts")}
            </h3>
            {!useCustomFonts ? (
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  {t("admin.fontsDefault")}
                </p>
                <button
                  type="button"
                  onClick={() => setUseCustomFonts(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50"
                >
                  <Type className="h-3.5 w-3.5" />
                  {t("admin.fontsCustom")}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      {t("admin.fontDisplay")}
                    </label>
                    <input
                      type="text"
                      value={fontDisplay}
                      onChange={(e) => setFontDisplay(e.target.value)}
                      placeholder={t("admin.fontDisplayPlaceholder")}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      {t("admin.fontBody")}
                    </label>
                    <input
                      type="text"
                      value={fontBody}
                      onChange={(e) => setFontBody(e.target.value)}
                      placeholder={t("admin.fontBodyPlaceholder")}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    {t("admin.googleFontsUrl")}
                  </label>
                  <input
                    type="url"
                    value={googleFontsUrl}
                    onChange={(e) => setGoogleFontsUrl(e.target.value)}
                    placeholder={t("admin.googleFontsUrlPlaceholder")}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    {t("admin.fontsHint")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFontDisplay("");
                    setFontBody("");
                    setGoogleFontsUrl("");
                    setUseCustomFonts(false);
                  }}
                  className="text-xs text-gray-500 underline hover:text-gray-700"
                >
                  {t("admin.fontsDefault")}
                </button>
              </div>
            )}
          </div>

          {/* Assets */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t("admin.images")}
            </h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <ImageUploadField
                label={t("admin.logo")}
                currentSrc={logo?.src}
                isUploading={uploadLogo.isPending}
                onUpload={handleUploadLogo}
                onRemove={() => setLogo(null)}
                hint={t("admin.logoHint")}
                maxSizeKB={5120}
              />
              <ImageUploadField
                label={t("admin.favicon")}
                currentSrc={favicon}
                accept="image/png,image/svg+xml,image/x-icon,image/webp"
                isUploading={uploadFavicon.isPending}
                onUpload={handleUploadFavicon}
                onRemove={() => setFavicon(null)}
                hint={t("admin.faviconHint")}
                maxSizeKB={2048}
              />
            </div>
          </div>

          {/* Preview */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <BrandPreviewCard
              primaryColor={primaryColor}
              secondaryColor={secondaryColor}
              logoSrc={logo?.src}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            {!isActiveProfile && (
              <>
                <button
                  type="button"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {t("action.delete")}
                </button>
                <button
                  type="button"
                  onClick={handleActivate}
                  disabled={activateProfile.isPending}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                >
                  {activateProfile.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Zap className="h-4 w-4" />
                  )}
                  {t("action.activate")}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={updateProfile.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {updateProfile.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saved ? t("action.saved") : t("action.save")}
            </button>
          </div>
        </>
      )}

      {/* Dialogs */}
      <ProfileCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateProfile}
        isPending={createProfile.isPending}
      />

      {selectedProfile && (
        <DeleteProfileDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          profileName={selectedProfile.name}
          onConfirm={handleDelete}
          isPending={deleteProfile.isPending}
        />
      )}
    </div>
  );
}
