"use client";

import { List, Loader2, Save, Trash2, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { khInputClass, khLabelClass } from "@/components/admin/knowledge-hub/styles";
import { adminHintClass } from "@/components/admin-ui/form-styles";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { uploadAdminSemenFileWithProgress } from "@/lib/admin-semen/semen-media-upload";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { ProviderLogo } from "./ProviderLogo";
import type { AdminSemenProviderRow } from "./SemenProvidersList";
import { SEMEN_PROVIDER_VERIFICATION_STATUS_OPTIONS, optionLabel } from "./semen-ui-options";

type AdminSemenProviderDetail = AdminSemenProviderRow & {
  description: string | null;
  descriptionBn: string | null;
  logoUploadedFileId: string | null;
};

type Props = { mode: "create" } | { mode: "edit"; providerId: string };

export function SemenProviderForm(props: Props) {
  const router = useRouter();
  const { lang, pick } = useAdminI18n();
  const providerId = props.mode === "edit" ? props.providerId : "";
  const [loadKey, setLoadKey] = useState(0);
  const [loading, setLoading] = useState(props.mode === "edit");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionBn, setDescriptionBn] = useState("");
  const [logoUploadedFileId, setLogoUploadedFileId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState("UNVERIFIED");
  const [sortOrder, setSortOrder] = useState("0");

  const load = useCallback(async () => {
    if (props.mode !== "edit") return;
    setLoading(true);
    setError(null);
    try {
      const data = await readAdminJson<{ provider: AdminSemenProviderDetail }>(
        await adminFetch(`/api/admin/semen-providers/${providerId}`),
      );
      const p = data.provider;
      setSlug(p.slug);
      setName(p.name);
      setNameBn(p.nameBn ?? "");
      setDescription(p.description ?? "");
      setDescriptionBn(p.descriptionBn ?? "");
      setLogoUploadedFileId(p.logoUploadedFileId ?? "");
      setIsActive(p.isActive);
      setVerificationStatus(p.verificationStatus);
      setSortOrder(String(p.sortOrder));
    } catch (e) {
      setError(adminErrorText(e, lang, pick("লোড করা যায়নি।", "Could not load.")));
    } finally {
      setLoading(false);
    }
  }, [props.mode, providerId, pick, lang]);

  useEffect(() => {
    void load();
  }, [load, loadKey]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        slug: slug.trim().toLowerCase(),
        name: name.trim(),
        nameBn: nameBn.trim() || null,
        description: description.trim() || null,
        descriptionBn: descriptionBn.trim() || null,
        logoUploadedFileId: logoUploadedFileId.trim() || null,
        isActive,
        verificationStatus,
        sortOrder: Number(sortOrder) || 0,
      };
      if (props.mode === "create") {
        const { provider } = await readAdminJson<{ provider: { id: string } }>(
          await adminFetch("/api/admin/semen-providers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }),
        );
        router.push(`/admin/semen-providers/${provider.id}`);
        router.refresh();
      } else {
        await readAdminJson<{ provider: unknown }>(
          await adminFetch(`/api/admin/semen-providers/${providerId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }),
        );
        router.push(`/admin/semen-providers/${providerId}`);
        router.refresh();
      }
    } catch (err) {
      setError(adminErrorText(err, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save.")));
    } finally {
      setSaving(false);
    }
  }

  async function onLogo(file: File | undefined) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError(pick("৫ MB-এর মধ্যে JPG, PNG বা WebP ছবি দিন।", "Choose a JPG, PNG or WebP image up to 5 MB."));
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadAdminSemenFileWithProgress({
        file,
        fileName: file.name,
        purpose: "ADMIN_SEMEN_PROVIDER_LOGO",
      });
      setLogoUploadedFileId(uploaded.fileId);
    } catch (err) {
      setError(adminErrorText(err, lang, pick("লোগো আপলোড করা যায়নি।", "Could not upload the logo.")));
    } finally {
      setUploading(false);
    }
  }

  const header = (
    <AdminPageHeader
      title={
        props.mode === "create"
          ? pick("নতুন সিমেন প্রদানকারী", "New semen provider")
          : pick("প্রদানকারী সম্পাদনা", "Edit provider")
      }
      description={pick(
        "কোম্পানির নাম, লোগো ও অবস্থা।",
        "The company's name, logo and status.",
      )}
      actions={
        <AdminActionButton href="/admin/semen-providers" variant="secondary">
          <List className="size-4" aria-hidden />
          {pick("তালিকা", "List")}
        </AdminActionButton>
      }
    />
  );

  if (loading) {
    return (
      <div className="space-y-5">
        {header}
        <AdminLoadingState message={pick("প্রদানকারী লোড হচ্ছে…", "Loading provider…")} />
      </div>
    );
  }

  if (props.mode === "edit" && error && !name) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState message={error} onRetry={() => setLoadKey((k) => k + 1)} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
        <AdminToastNotice message={error} kind="error" />

        <AdminFormSection
          title={pick("পরিচয়", "Identity")}
        >
          <div className="grid gap-4 sm:grid-cols-2">
          <label className={khLabelClass()}>
            {pick("নাম (English)", "Name (English)")} <span className="text-rose-600">*</span>
            <input
              required
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              className={khInputClass()}
              disabled={saving}
            />
          </label>
          <label className={khLabelClass()}>
            {pick("নাম (বাংলা)", "Name (Bengali)")}
            <input
              value={nameBn}
              onChange={(ev) => setNameBn(ev.target.value)}
              className={khInputClass()}
              disabled={saving}
            />
          </label>
          <label className={khLabelClass()}>
            {pick("সিস্টেম কোড", "System code")} <span className="text-rose-600">*</span>
            <input
              required
              value={slug}
              onChange={(ev) => setSlug(ev.target.value)}
              className={khInputClass()}
              disabled={saving}
            />
            <span className={adminHintClass}>
              {pick("ছোট হাতের ইংরেজি ও হাইফেন, যেমন milk-vita", "Lowercase letters and hyphens, e.g. milk-vita")}
            </span>
          </label>
          </div>
        </AdminFormSection>

        <AdminFormSection
          title={pick("বিবরণ ও লোগো", "Description and logo")}
        >
          <div className="grid gap-4 sm:grid-cols-2">
          <label className={khLabelClass()}>
            {pick("বিবরণ (English)", "Description (English)")}
            <textarea
              value={description}
              onChange={(ev) => setDescription(ev.target.value)}
              className={khInputClass()}
              rows={3}
              disabled={saving}
            />
          </label>
          <label className={khLabelClass()}>
            {pick("বিবরণ (বাংলা)", "Description (Bengali)")}
            <textarea
              value={descriptionBn}
              onChange={(ev) => setDescriptionBn(ev.target.value)}
              className={khInputClass()}
              rows={3}
              disabled={saving}
            />
          </label>
          </div>
          <div>
            <p className={khLabelClass()}>{pick("লোগো", "Logo")}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <ProviderLogo name={name || "?"} fileId={logoUploadedFileId || null} className="size-16" />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] px-4 py-2 text-sm font-medium hover:border-[#ff6c2f] hover:text-[#ff6c2f] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#ff6c2f]">
                {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <UploadCloud className="size-4" aria-hidden />}
                {uploading ? pick("আপলোড হচ্ছে…", "Uploading…") : pick("ছবি বেছে নিন", "Choose an image")}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={saving || uploading}
                  onChange={(ev) => {
                    void onLogo(ev.target.files?.[0]);
                    ev.target.value = "";
                  }}
                />
              </label>
              {logoUploadedFileId ? (
                <AdminActionButton variant="ghost" disabled={saving || uploading} onClick={() => setLogoUploadedFileId("")}>
                  <Trash2 className="size-4" aria-hidden />
                  {pick("লোগো সরান", "Remove logo")}
                </AdminActionButton>
              ) : null}
            </div>
          </div>
        </AdminFormSection>

        <AdminFormSection title={pick("স্ট্যাটাস", "Status")}>
          <div className="grid gap-4 sm:grid-cols-2">
          <label className={khLabelClass()}>
            {pick("যাচাই স্তর", "Verification tier")}
            <select
              value={verificationStatus}
              onChange={(ev) => setVerificationStatus(ev.target.value)}
              className={khInputClass()}
              disabled={saving}
            >
              {SEMEN_PROVIDER_VERIFICATION_STATUS_OPTIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {optionLabel(v, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className={khLabelClass()}>
            {pick("সাজানো ক্রম", "Sort order")}
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(ev) => setSortOrder(ev.target.value)}
              className={khInputClass()}
              disabled={saving}
            />
          </label>
          </div>
          <label className="inline-flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              className="size-4 accent-[#ff6c2f]"
              checked={isActive}
              onChange={(ev) => setIsActive(ev.target.checked)}
              disabled={saving}
            />
            {pick("সক্রিয়", "Active")}
          </label>
        </AdminFormSection>

        <div className="flex flex-wrap gap-3">
          <AdminActionButton type="submit" variant="primary" disabled={saving || uploading}>
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {saving ? pick("সংরক্ষণ…", "Saving…") : pick("সংরক্ষণ", "Save")}
          </AdminActionButton>
          <AdminActionButton type="button" variant="secondary" href={providerId ? `/admin/semen-providers/${providerId}` : "/admin/semen-providers"}>
            {pick("বাতিল", "Cancel")}
          </AdminActionButton>
        </div>
      </form>
    </div>
  );
}
