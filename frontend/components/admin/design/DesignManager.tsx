"use client";

import { useState, useEffect } from "react";
import { Save, Loader2, Zap, Trash2 } from "lucide-react";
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

export function DesignManager() {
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

    await updateProfile.mutateAsync({
      id: selectedProfileId,
      data: {
        primaryColor,
        secondaryColor,
        logo,
        favicon,
        entity: entity || null,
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
            Editando:{" "}
            <span className="font-semibold text-gray-900">
              &ldquo;{selectedProfile.name}&rdquo;
            </span>
          </div>

          {/* Entity */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              Entidad
            </h3>
            <div className="max-w-sm">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Nombre de la entidad
              </label>
              <input
                type="text"
                value={entity}
                onChange={(e) => setEntity(e.target.value)}
                placeholder="Ej: Santander, Bankinter..."
                maxLength={100}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <p className="mt-1 text-xs text-gray-400">
                Se usa en el prompt del agente IA (ej: &ldquo;Favoritos Santander&rdquo;)
              </p>
            </div>
          </div>

          {/* Colors */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              Colores
            </h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <ColorPickerField
                label="Color primario"
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ColorPickerField
                label="Color secundario"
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

          {/* Assets */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              Imágenes
            </h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <ImageUploadField
                label="Logo"
                currentSrc={logo?.src}
                isUploading={uploadLogo.isPending}
                onUpload={handleUploadLogo}
                onRemove={() => setLogo(null)}
                hint="Máx. 5 MB. Ratio horizontal (1.5:1 a 10:1). Se redimensiona automáticamente a ≤800×200px"
                maxSizeKB={5120}
              />
              <ImageUploadField
                label="Favicon"
                currentSrc={favicon}
                accept="image/png,image/svg+xml,image/x-icon,image/webp"
                isUploading={uploadFavicon.isPending}
                onUpload={handleUploadFavicon}
                onRemove={() => setFavicon(null)}
                hint="Máx. 2 MB, aprox. cuadrado. Se redimensiona automáticamente a ≤256×256px"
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
                  Eliminar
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
                  Activar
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
              {saved ? "Guardado" : "Guardar"}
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
