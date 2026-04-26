"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { headerLogoPresets, isHeaderLogoPresetKey } from "@repo/ui";

import { createClient } from "@/utils/supabase/client";

import { buildLogoPath, getBrandAssetStoragePath } from "./brand-assets";
import { dayKeys, dayLabels, type DealerBusinessSettings } from "./schema";

type SettingsFormProps = {
  dealershipId: string;
  dealershipName: string;
  slug: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  websiteUrl: string | null;
  businessSettings: DealerBusinessSettings;
  action: (formData: FormData) => Promise<void>;
};

export function SettingsForm({
  dealershipId,
  dealershipName,
  slug,
  logoUrl,
  phone,
  address,
  websiteUrl,
  businessSettings,
  action,
}: SettingsFormProps) {
  const defaultSectionId = "store-identity";
  const [currentLogoUrl, setCurrentLogoUrl] = useState(logoUrl);
  const [currentSecondaryLogoUrl, setCurrentSecondaryLogoUrl] = useState(
    businessSettings.secondary_logo_url ?? "",
  );
  const [activeSection, setActiveSection] = useState<string>(defaultSectionId);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, startUploadTransition] = useTransition();
  const [preview, setPreview] = useState({
    name: dealershipName,
    tagline: businessSettings.tagline ?? "",
    storeInformation: businessSettings.store_information ?? "",
    phone: phone ?? "",
    address: address ?? "",
    primaryColor: businessSettings.colors?.primary ?? "#c65b2a",
    secondaryColor: businessSettings.colors?.secondary ?? "#112031",
  });

  function getContrastColor(hex: string) {
    const normalized = hex.replace("#", "");

    if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
      return "#ffffff";
    }

    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    return luminance > 0.6 ? "#0f172a" : "#ffffff";
  }

  const primaryTextColor = getContrastColor(preview.primaryColor);
  const secondaryTextColor = getContrastColor(preview.secondaryColor);
  const settingsSections = [
    { id: "store-identity", label: "Identity" },
    { id: "logos", label: "Logos" },
    { id: "theme", label: "Theme" },
    { id: "contact", label: "Contact" },
    { id: "store-story", label: "Story" },
    { id: "store-hours", label: "Hours" },
    { id: "social-links", label: "Social" },
  ] as const;

  function toggleSection(sectionId: string) {
    setActiveSection((current) => (current === sectionId ? "" : sectionId));
  }

  async function replaceLogo(file: File) {
    const supabase = createClient();
    const storage = supabase.storage.from("brand-assets");
    const nextPath = buildLogoPath(dealershipId, file.name);
    const previousPath = currentLogoUrl ? getBrandAssetStoragePath(currentLogoUrl) : null;

    const { error: uploadError } = await storage.upload(nextPath, file, {
      cacheControl: "31536000",
      upsert: false,
      contentType: file.type || "image/png",
    });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = storage.getPublicUrl(nextPath);
    setCurrentLogoUrl(data.publicUrl);
    setHasUnsavedChanges(true);

    if (previousPath) {
      await storage.remove([previousPath]);
    }
  }

  function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    startUploadTransition(async () => {
      setUploadError(null);

      try {
        await replaceLogo(file);
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : "Logo upload failed");
      }
    });
  }

  function handleLogoDelete() {
    if (!currentLogoUrl) {
      return;
    }

    startUploadTransition(async () => {
      setUploadError(null);
      const supabase = createClient();
      const storagePath = getBrandAssetStoragePath(currentLogoUrl);

      if (storagePath) {
        const { error } = await supabase.storage.from("brand-assets").remove([storagePath]);

        if (error) {
          setUploadError(error.message);
          return;
        }
      }

      setCurrentLogoUrl(null);
      setHasUnsavedChanges(true);
    });
  }

  function handleSecondaryPresetSelect(presetKey: string) {
    setUploadError(null);
    setCurrentSecondaryLogoUrl(presetKey);
    setHasUnsavedChanges(true);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_360px]">
      <form
        action={action}
        onChange={() => setHasUnsavedChanges(true)}
        className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)]"
      >
        <input type="hidden" name="logo_url" value={currentLogoUrl ?? ""} />
        <input type="hidden" name="secondary_logo_url" value={currentSecondaryLogoUrl} />

        <section className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Settings</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Shape how your storefront looks and how buyers contact your dealership.
              </p>
              {hasUnsavedChanges ? (
                <p className="mt-2 text-sm font-semibold text-orange-600">
                  You have unsaved changes. Click Save Settings before leaving.
                </p>
              ) : null}
            </div>
            <button className="w-full rounded-2xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_30px_rgba(249,115,22,0.24)] transition hover:bg-orange-600 lg:w-auto">
              Save Settings
            </button>
          </div>

          <div className="sticky top-4 z-10 -mx-1 overflow-x-auto rounded-[1.5rem] border border-slate-200 bg-slate-50/95 px-3 py-3 backdrop-blur">
            <div className="flex min-w-max gap-2">
              {settingsSections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                    activeSection === section.id
                      ? "border-orange-300 bg-orange-50 text-orange-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:text-orange-600"
                  }`}
                >
                  {section.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Dealership Name</span>
              <input
                name="name"
                defaultValue={dealershipName}
                onChange={(event) => setPreview((current) => ({ ...current, name: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                required
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-semibold text-slate-700">Storefront Slug</span>
              <input
                value={slug}
                readOnly
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 outline-none"
              />
            </label>
          </div>
        </section>

        <section id="store-identity" className="scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => toggleSection("store-identity")}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Store Identity</h2>
              <p className="mt-1 text-sm text-slate-500">
                Set the core business identity buyers will see first.
              </p>
            </div>
            <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "store-identity" ? "rotate-180" : ""}`}>v</span>
          </button>
          <div className={activeSection === "store-identity" ? "" : "hidden"}>
            <div className="border-t border-slate-200 p-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Tagline</span>
                  <input
                    name="tagline"
                    defaultValue={businessSettings.tagline ?? ""}
                    maxLength={80}
                    onChange={(event) => setPreview((current) => ({ ...current, tagline: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                    placeholder="Family owned, trusted locally, and ready to help"
                  />
                </label>

                <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-sm font-semibold text-slate-700">Storefront URL</p>
                  <p className="mt-1 text-sm text-slate-500">Your public page uses this slug.</p>
                  <p className="mt-2 text-sm font-medium text-slate-800">/{slug}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="logos" className="scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => toggleSection("logos")}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Logos</h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage the large storefront logo and the compact header mark separately.
              </p>
            </div>
            <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "logos" ? "rotate-180" : ""}`}>v</span>
          </button>
          <div className={activeSection === "logos" ? "" : "hidden"}>
            <div className="border-t border-slate-200 p-5">
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">Primary Storefront Logo</p>
                  <div className="relative mt-3 flex aspect-square items-center justify-center overflow-hidden rounded-[1.25rem] bg-white">
                    {currentLogoUrl ? (
                      <Image
                        src={currentLogoUrl}
                        alt={`${preview.name || dealershipName} logo`}
                        fill
                        className="object-contain p-4"
                        sizes="220px"
                      />
                    ) : (
                      <span className="px-4 text-center text-sm text-slate-400">No logo uploaded</span>
                    )}
                  </div>
                  <div className="mt-4 space-y-3">
                    <label className="block cursor-pointer rounded-2xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-800">
                      {isUploading ? "Uploading..." : "Upload Main Logo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    <p className="rounded-2xl bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">
                      Best results: upload a wide transparent logo, ideally PNG or WebP, around 1200px
                      wide. This is used on the storefront home hero.
                    </p>
                    {currentLogoUrl ? (
                      <button
                        type="button"
                        onClick={handleLogoDelete}
                        className="w-full rounded-2xl border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        Remove Main Logo
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">Header Logo</p>
                  <div className="mt-3 flex min-h-[88px] items-center justify-center overflow-hidden rounded-[1.25rem] bg-white px-4 py-5">
                    {isHeaderLogoPresetKey(currentSecondaryLogoUrl) ? (
                      (() => {
                        const preset = headerLogoPresets.find(
                          (candidate) => candidate.key === currentSecondaryLogoUrl,
                        );
                        if (!preset) {
                          return (
                            <span className="px-4 text-center text-sm text-slate-400">
                              No header logo selected
                            </span>
                          );
                        }
                        const Logo = preset.Logo;
                        return (
                          <Logo
                            className="max-h-12 w-auto max-w-full object-contain"
                            primaryColor={preview.primaryColor}
                          />
                        );
                      })()
                    ) : (
                      <span className="px-4 text-center text-sm text-slate-400">No header logo selected</span>
                    )}
                  </div>
                  <div className="mt-4 space-y-3">
                    <p className="rounded-2xl bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">
                      Choose one of the preset SVG marks for the inventory and vehicle-page header.
                    </p>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Preset Options
                      </p>
                      <div className="mt-3 grid gap-3">
                        {headerLogoPresets.map((preset) => {
                          const isActive = currentSecondaryLogoUrl === preset.key;
                          return (
                            <button
                              key={preset.key}
                              type="button"
                              onClick={() => handleSecondaryPresetSelect(preset.key)}
                              className={`flex items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${
                                isActive
                                  ? "border-orange-300 bg-orange-50"
                                  : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100"
                              }`}
                            >
                              <div className="flex h-14 w-24 items-center justify-center overflow-hidden rounded-xl bg-white px-2">
                                <preset.Logo
                                  className="max-h-10 w-auto max-w-full object-contain"
                                  primaryColor={preview.primaryColor}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800">{preset.label}</p>
                                <p className="text-xs text-slate-500">Use built-in header logo</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {currentSecondaryLogoUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentSecondaryLogoUrl("");
                        setHasUnsavedChanges(true);
                      }}
                      className="w-full rounded-2xl border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                        Clear Header Logo
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {uploadError ? (
                <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{uploadError}</p>
              ) : null}
            </div>
          </div>
        </section>

        <section id="theme" className="scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => toggleSection("theme")}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Theme</h2>
              <p className="mt-1 text-sm text-slate-500">
                These colors drive the storefront hero and overall brand tone.
              </p>
            </div>
            <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "theme" ? "rotate-180" : ""}`}>v</span>
          </button>
          <div className={activeSection === "theme" ? "" : "hidden"}>
            <div className="border-t border-slate-200 p-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Primary Color</span>
                  <input
                    type="color"
                    name="primary_color"
                    defaultValue={preview.primaryColor}
                    onChange={(event) =>
                      setPreview((current) => ({ ...current, primaryColor: event.target.value }))
                    }
                    className="h-14 w-full rounded-2xl border border-slate-200 bg-white p-2"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Secondary Color</span>
                  <input
                    type="color"
                    name="secondary_color"
                    defaultValue={preview.secondaryColor}
                    onChange={(event) =>
                      setPreview((current) => ({ ...current, secondaryColor: event.target.value }))
                    }
                    className="h-14 w-full rounded-2xl border border-slate-200 bg-white p-2"
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => toggleSection("contact")}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Contact</h2>
              <p className="mt-1 text-sm text-slate-500">
                These details can power call buttons, contact blocks, and trust signals on the storefront.
              </p>
            </div>
            <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "contact" ? "rotate-180" : ""}`}>v</span>
          </button>
          <div className={activeSection === "contact" ? "" : "hidden"}>
            <div className="border-t border-slate-200 p-5">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Phone</span>
                  <input
                    name="phone"
                    defaultValue={phone ?? ""}
                    onChange={(event) => setPreview((current) => ({ ...current, phone: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                    placeholder="(555) 555-0199"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Website URL</span>
                  <input
                    name="website_url"
                    type="url"
                    defaultValue={websiteUrl ?? ""}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                    placeholder="https://www.yourdealership.com"
                  />
                </label>

                <label className="space-y-2 md:col-span-2">
                  <span className="text-sm font-semibold text-slate-700">Address</span>
                  <input
                    name="address"
                    defaultValue={address ?? ""}
                    onChange={(event) => setPreview((current) => ({ ...current, address: event.target.value }))}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                    placeholder="123 Main St, Dallas, TX 75201"
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        <section id="store-story" className="scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => toggleSection("store-story")}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Store Story</h2>
              <p className="mt-1 text-sm text-slate-500">
                Tell buyers what makes this dealership trustworthy, local, and easy to work with.
              </p>
            </div>
            <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "store-story" ? "rotate-180" : ""}`}>v</span>
          </button>
          <div className={activeSection === "store-story" ? "" : "hidden"}>
            <div className="border-t border-slate-200 p-5">
              <label className="space-y-2">
                <span className="text-sm font-semibold text-slate-700">Store Information</span>
                <textarea
                  name="store_information"
                  defaultValue={businessSettings.store_information ?? ""}
                  rows={6}
                  onChange={(event) =>
                    setPreview((current) => ({
                      ...current,
                      storeInformation: event.target.value,
                    }))
                  }
                  className="w-full rounded-3xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                  placeholder="Tell buyers what makes this dealership trustworthy, local, and easy to work with."
                />
              </label>
            </div>
          </div>
        </section>

        <section id="store-hours" className="scroll-mt-24">
          <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => toggleSection("store-hours")}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Store Hours</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add weekly hours for the storefront.
                </p>
              </div>
              <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "store-hours" ? "rotate-180" : ""}`}>
                v
              </span>
            </button>

            <div className={activeSection === "store-hours" ? "" : "hidden"}>
              <div className="border-t border-slate-200">
                <div className="overflow-x-auto">
                  <div className="min-w-[720px]">
                    <div className="grid grid-cols-[140px_1fr_1fr_120px] gap-3 bg-slate-50 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                      <span>Day</span>
                      <span>Open</span>
                      <span>Close</span>
                      <span>Closed</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {dayKeys.map((day) => {
                        const hours = businessSettings.hours?.[day];
                        return (
                          <div
                            key={day}
                            className="grid grid-cols-[140px_1fr_1fr_120px] gap-3 px-4 py-3"
                          >
                            <div className="flex items-center text-sm font-semibold text-slate-700">
                              {dayLabels[day]}
                            </div>
                            <input
                              type="time"
                              name={`hours.${day}.open`}
                              defaultValue={hours?.open ?? ""}
                              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                            />
                            <input
                              type="time"
                              name={`hours.${day}.close`}
                              defaultValue={hours?.close ?? ""}
                              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                            />
                            <label className="flex items-center justify-start gap-3 text-sm font-medium text-slate-600">
                              <input
                                type="checkbox"
                                name={`hours.${day}.closed`}
                                defaultChecked={Boolean(hours?.closed)}
                                className="h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                              />
                              Closed
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="social-links" className="scroll-mt-24">
          <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => toggleSection("social-links")}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Social Links</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Optional for now, but useful later for trust and lead capture.
                </p>
              </div>
              <span className={`text-sm font-semibold text-slate-500 transition ${activeSection === "social-links" ? "rotate-180" : ""}`}>
                v
              </span>
            </button>

            <div className={activeSection === "social-links" ? "" : "hidden"}>
              <div className="border-t border-slate-200 px-5 py-5">
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="space-y-2">
                    <span className="text-sm font-semibold text-slate-700">Facebook</span>
                    <input
                      name="facebook_url"
                      type="url"
                      defaultValue={businessSettings.socials?.facebook ?? ""}
                      className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                      placeholder="https://facebook.com/yourpage"
                    />
                  </label>

                  <label className="space-y-2">
                    <span className="text-sm font-semibold text-slate-700">Instagram</span>
                    <input
                      name="instagram_url"
                      type="url"
                      defaultValue={businessSettings.socials?.instagram ?? ""}
                      className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                      placeholder="https://instagram.com/yourpage"
                    />
                  </label>

                  <label className="space-y-2">
                    <span className="text-sm font-semibold text-slate-700">TikTok</span>
                    <input
                      name="tiktok_url"
                      type="url"
                      defaultValue={businessSettings.socials?.tiktok ?? ""}
                      className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                      placeholder="https://tiktok.com/@yourpage"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-slate-100 pt-4 text-sm text-slate-500">
          Settings are saved as one profile and reflected on the storefront.
        </div>
      </form>

      <aside
        className="rounded-[2rem] border border-slate-200 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)]"
        style={{ background: "#fff" }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Live Preview</p>
        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-[#f7f2ea] shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex h-12 w-16 items-center justify-center overflow-hidden rounded-xl bg-transparent">
                {isHeaderLogoPresetKey(currentSecondaryLogoUrl) ? (
                  (() => {
                    const preset = headerLogoPresets.find(
                      (candidate) => candidate.key === currentSecondaryLogoUrl,
                    );
                    if (!preset) {
                      return null;
                    }
                    const Logo = preset.Logo;
                    return (
                      <Logo
                        className="max-h-8 w-auto max-w-full object-contain"
                        primaryColor={preview.primaryColor}
                      />
                    );
                  })()
                ) : currentLogoUrl ? (
                  <Image
                    src={currentLogoUrl}
                    alt={`${preview.name || dealershipName} logo`}
                    fill
                    className="object-contain p-2"
                    sizes="64px"
                  />
                ) : (
                  <span className="text-base font-semibold text-slate-400">
                    {(preview.name || dealershipName).charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <p
                className="truncate rounded-full px-4 py-2 text-sm font-semibold text-white"
                style={{ backgroundColor: preview.primaryColor }}
              >
                {preview.name || dealershipName}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] leading-none">
              {preview.phone ? (
                <span
                  className="rounded-full px-3 py-2 font-semibold text-white"
                  style={{ backgroundColor: preview.secondaryColor }}
                >
                  {preview.phone}
                </span>
              ) : null}
            </div>
          </div>

          <div
            className="m-3 rounded-[1.5rem] p-5"
            style={{
              background: `linear-gradient(135deg, color-mix(in srgb, ${preview.primaryColor} 64%, #1f3350) 0%, ${preview.secondaryColor} 100%)`,
            }}
          >
            {currentLogoUrl ? (
              <div className="relative mb-4 h-20 w-full">
                <Image
                  src={currentLogoUrl}
                  alt={`${preview.name || dealershipName} main logo`}
                  fill
                  className="object-contain object-left"
                  sizes="320px"
                />
              </div>
            ) : null}

            <h3 className="text-[2rem] font-semibold leading-none tracking-tight text-white">
              {preview.name || dealershipName}
            </h3>
            <p className="mt-3 text-sm font-medium text-white/90">
              {preview.tagline || "Quality vehicles. Great prices. No hassle."}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className="rounded-full px-3 py-2 text-xs font-semibold"
                style={{ backgroundColor: "#fff", color: preview.secondaryColor }}
              >
                Browse Inventory
              </span>
              <span className="rounded-full border border-white/30 px-3 py-2 text-xs font-semibold text-white">
                Featured Vehicles
              </span>
            </div>

            <div className="mt-5 grid gap-4 border-t border-white/15 pt-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">About</p>
                <p className="mt-2 text-sm leading-6 text-white/85">
                  {preview.storeInformation ||
                    "Current inventory, contact details, and trusted dealership information in one place."}
                </p>
              </div>

              {(preview.phone || preview.address) ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">Contact</p>
                  <div className="mt-2 grid gap-2 text-sm font-semibold text-white/90">
                    {preview.phone ? <span>{preview.phone}</span> : null}
                    {preview.address ? <span>{preview.address}</span> : null}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">Theme</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span
                    className="rounded-full px-3 py-2 text-xs font-semibold"
                    style={{ backgroundColor: preview.primaryColor, color: primaryTextColor }}
                  >
                    Primary
                  </span>
                  <span
                    className="rounded-full px-3 py-2 text-xs font-semibold"
                    style={{ backgroundColor: preview.secondaryColor, color: secondaryTextColor }}
                  >
                    Secondary
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
