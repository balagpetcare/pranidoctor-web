/* Streaming previews come from the portal media route, which is same-origin and cookie-scoped; next/image would
   have to be told about a host it cannot see and would break on a self-hosted deployment. */
/* eslint-disable @next/next/no-img-element */
"use client";

/**
 * Media and document vault for one bull dossier.
 *
 * Everything a partner uploads is a row on `SemenBullMedia`: a photo, a clip or a scan. The row carries its own
 * moderation state, which is why this component edits captions and order but never the status â€” approval belongs to
 * the council, and a company editing its own approval would make the public gate meaningless.
 *
 * Files are uploaded immediately (they are bytes on the object store, not a form field) and described here. The
 * parent saves the collection in one request, so an order or a caption changed without a save is not lost bytes.
 */
import { Image as ImageIcon, Loader2, Star, Trash2, Upload, Video, X } from "lucide-react";
import { useRef, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { cn } from "@/lib/cn";
import type { DossierResult, DossierUpload } from "@/lib/semen/bull-dossier-client";
import type { BullMediaKind, BullMediaRole, BullMediaRow } from "@/lib/portal/semen-api";

import { Alert, Field, StatusPill, inputClass, selectClass } from "@/components/portal/portal-ui";

const KINDS: BullMediaKind[] = ["PHOTO", "VIDEO", "DOCUMENT"];

const KIND_KEYS: Record<BullMediaKind, AdminMessageKey> = {
  PHOTO: "portal.bulls.media.kindPHOTO",
  VIDEO: "portal.bulls.media.kindVIDEO",
  DOCUMENT: "portal.bulls.media.kindDOCUMENT",
};

const HINT_KEYS: Record<BullMediaKind, AdminMessageKey> = {
  PHOTO: "portal.bulls.media.hintPHOTO",
  VIDEO: "portal.bulls.media.hintVIDEO",
  DOCUMENT: "portal.bulls.media.hintDOCUMENT",
};

const ROLE_KEYS: Record<BullMediaRole, AdminMessageKey> = {
  COVER: "portal.bulls.media.roleCover",
  GALLERY: "portal.bulls.media.roleGallery",
  PEDIGREE_CERTIFICATE: "portal.bulls.media.rolePedigree",
  HEALTH_CERTIFICATE: "portal.bulls.media.roleHealth",
  GENOMIC_REPORT: "portal.bulls.media.roleGenomic",
  OWNERSHIP_PROOF: "portal.bulls.media.roleOwnership",
  PROGENY_PROOF: "portal.bulls.media.roleProgeny",
  SHOW_AWARD: "portal.bulls.media.roleAward",
};

/** Roles offered for each kind: a clip is never a certificate, a scan is never a cover. */
const ROLES_FOR_KIND: Record<BullMediaKind, BullMediaRole[]> = {
  PHOTO: ["COVER", "GALLERY", "SHOW_AWARD"],
  VIDEO: ["GALLERY"],
  DOCUMENT: [
    "PEDIGREE_CERTIFICATE",
    "HEALTH_CERTIFICATE",
    "GENOMIC_REPORT",
    "OWNERSHIP_PROOF",
    "PROGENY_PROOF",
    "SHOW_AWARD",
  ],
};

const ACCEPT_FOR_KIND: Record<BullMediaKind, string> = {
  PHOTO: "image/*",
  VIDEO: "video/*",
  DOCUMENT: "application/pdf,image/*",
};

const fmtBytes = (n: number | null): string => {
  if (n === null) return "â€”";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

export function BullMediaManager({
  media,
  onChange,
  readOnly,
  upload,
  mediaUrl,
}: Readonly<{
  media: BullMediaRow[];
  onChange: (next: BullMediaRow[]) => void;
  readOnly: boolean;
  /** The bytes go where the surface stores them; the editor only names the kind it is attaching. */
  upload: (file: File, kind: BullMediaKind) => Promise<DossierResult<DossierUpload>>;
  mediaUrl: (fileId: string) => string;
}>) {
  const { t } = useAdminI18n();
  const [uploading, setUploading] = useState<BullMediaKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<Partial<Record<BullMediaKind, HTMLInputElement | null>>>({});

  async function uploadFile(kind: BullMediaKind, file: File) {
    setUploading(kind);
    setError(null);
    const r = await upload(file, kind);
    setUploading(null);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    onChange([
      ...media,
      {
        kind,
        // A first photo is the cover until somebody says otherwise; the server still enforces one cover only.
        role: kind === "PHOTO" && !media.some((m) => m.role === "COVER") ? "COVER" : defaultRole(kind),
        uploadedFileId: r.data.fileId,
        captionBn: null,
        captionEn: null,
        sortOrder: media.length,
        moderationStatus: "DRAFT",
        isPublic: false,
        widthPx: r.data.widthPx,
        heightPx: r.data.heightPx,
        sizeBytes: r.data.sizeBytes,
        mimeType: r.data.mimeType,
      },
    ]);
  }

  const patchRow = (index: number, next: Partial<BullMediaRow>) =>
    onChange(media.map((row, i) => (i === index ? { ...row, ...next } : row)));

  const remove = (index: number) => onChange(media.filter((_, i) => i !== index));

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= media.length) return;
    const next = [...media];
    const [row] = next.splice(index, 1);
    if (!row) return;
    next.splice(target, 0, row);
    onChange(next.map((r, i) => ({ ...r, sortOrder: i })));
  };

  /** Setting a cover clears the previous one: two covers on one bull would make the card depend on row order. */
  const setCover = (index: number) =>
    onChange(
      media.map((row, i) =>
        i === index
          ? { ...row, role: "COVER" }
          : row.role === "COVER"
            ? { ...row, role: "GALLERY" }
            : row,
      ),
    );

  const grouped: Record<BullMediaKind, number[]> = { PHOTO: [], VIDEO: [], DOCUMENT: [] };
  media.forEach((row, index) => grouped[row.kind].push(index));

  return (
    <div className="portal-media">
      <Alert message={error} />
      <div className="portal-media-upload">
        {KINDS.map((kind) => (
          <div key={kind} className="portal-media-upload-item">
            <p className="portal-media-upload-title">
              {kind === "PHOTO" ? <ImageIcon size={15} aria-hidden="true" /> : null}
              {kind === "VIDEO" ? <Video size={15} aria-hidden="true" /> : null}
              {kind === "DOCUMENT" ? <Upload size={15} aria-hidden="true" /> : null}
              {t(KIND_KEYS[kind])}
            </p>
            <p className="portal-hint">{t(HINT_KEYS[kind])}</p>
            <input
              ref={(el) => {
                inputs.current[kind] = el;
              }}
              type="file"
              accept={ACCEPT_FOR_KIND[kind]}
              className="portal-hidden-file"
              disabled={readOnly || uploading !== null}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void uploadFile(kind, file);
              }}
            />
            <button
              type="button"
              className="portal-button portal-button-secondary portal-button-sm"
              disabled={readOnly || uploading !== null}
              onClick={() => inputs.current[kind]?.click()}
            >
              {uploading === kind ? (
                <Loader2 size={14} className="portal-spin" aria-hidden="true" />
              ) : (
                <Upload size={14} aria-hidden="true" />
              )}
              {uploading === kind ? t("portal.bulls.media.uploading") : t("portal.bulls.media.chooseFile")}
            </button>
          </div>
        ))}
      </div>

      {media.length === 0 ? <p className="portal-note">{t("portal.bulls.media.empty")}</p> : null}

      {media.length > 0 ? (
        <ol className="portal-media-list">
          {media.map((row, index) => (
            <li key={`${row.uploadedFileId}-${index}`} className="portal-media-row">
              <div className="portal-media-thumb">
                {row.kind === "PHOTO" ? (
                  <img src={mediaUrl(row.uploadedFileId)} alt="" loading="lazy" />
                ) : row.kind === "VIDEO" ? (
                  <video src={mediaUrl(row.uploadedFileId)} controls preload="metadata" />
                ) : (
                  <a
                    className="portal-media-doc"
                    href={mediaUrl(row.uploadedFileId)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("portal.bulls.media.openDocument")}
                  </a>
                )}
              </div>

              <div className="portal-media-fields">
                <div className="portal-media-meta">
                  <StatusPill status={row.kind} />
                  <StatusPill status={row.moderationStatus} />
                  {row.isPublic ? <span className="portal-pill portal-pill-ok">{t("portal.bulls.media.public")}</span> : null}
                  <span className="portal-hint">
                    {row.widthPx && row.heightPx ? `${row.widthPx}Ã—${row.heightPx} Â· ` : ""}
                    {fmtBytes(row.sizeBytes)}
                  </span>
                </div>
                <div className="portal-grid-2">
                  <Field label={t("portal.bulls.media.captionBn")}>
                    <input
                      className={inputClass}
                      value={row.captionBn ?? ""}
                      disabled={readOnly}
                      maxLength={300}
                      onChange={(e) => patchRow(index, { captionBn: e.target.value || null })}
                    />
                  </Field>
                  <Field label={t("portal.bulls.media.captionEn")}>
                    <input
                      className={inputClass}
                      value={row.captionEn ?? ""}
                      disabled={readOnly}
                      maxLength={300}
                      onChange={(e) => patchRow(index, { captionEn: e.target.value || null })}
                    />
                  </Field>
                  <Field label={t("portal.bulls.media.role")}>
                    <select
                      className={selectClass}
                      value={row.role}
                      disabled={readOnly}
                      onChange={(e) => patchRow(index, { role: e.target.value as BullMediaRole })}
                    >
                      {ROLES_FOR_KIND[row.kind].map((role) => (
                        <option key={role} value={role}>
                          {t(ROLE_KEYS[role])}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>

              <div className="portal-media-actions">
                {row.kind === "PHOTO" && row.role !== "COVER" ? (
                  <button
                    type="button"
                    className="portal-icon-button"
                    title={t("portal.bulls.media.makeCover")}
                    disabled={readOnly}
                    onClick={() => setCover(index)}
                  >
                    <Star size={15} aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  className="portal-icon-button"
                  title={t("portal.common.moveUp")}
                  disabled={readOnly || index === 0}
                  onClick={() => move(index, -1)}
                >
                  â†‘
                </button>
                <button
                  type="button"
                  className="portal-icon-button"
                  title={t("portal.common.moveDown")}
                  disabled={readOnly || index === media.length - 1}
                  onClick={() => move(index, 1)}
                >
                  â†“
                </button>
                <button
                  type="button"
                  className={cn("portal-icon-button", "portal-icon-danger")}
                  title={t("portal.common.remove")}
                  disabled={readOnly}
                  onClick={() => remove(index)}
                >
                  {readOnly ? <X size={15} aria-hidden="true" /> : <Trash2 size={15} aria-hidden="true" />}
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

function defaultRole(kind: BullMediaKind): BullMediaRole {
  return kind === "PHOTO" ? "GALLERY" : kind === "VIDEO" ? "GALLERY" : "PEDIGREE_CERTIFICATE";
}
