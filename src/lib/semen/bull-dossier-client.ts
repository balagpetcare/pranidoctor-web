"use client";

/**
 * The two data sources behind the one bull-dossier editor.
 *
 * The dossier is one document and one component on both surfaces. What differs between the company portal and the
 * platform admin is only where the bytes come from and what a save means: the portal writes a draft in place and
 * turns an approved bull's edit into a change request the council reviews, while the admin writes everything
 * directly because there is no reviewer above that actor. Field set, section order, the diff and the gap list are
 * the same code on both sides, so a column added to a bull cannot be writable on one surface and invisible on the
 * other.
 */
import { adminFetch } from "@/lib/admin/admin-fetch";
import { ADMIN_STEP_UP_HEADER } from "@/lib/admin/admin-stepup";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { uploadAdminSemenFileWithProgress } from "@/lib/admin-semen/semen-media-upload";
import {
  semenApi,
  type BullDetail,
  type BullEventRow,
  type BullMediaKind,
  type BullMediaRow,
  type BullProgenyRow,
} from "@/lib/portal/semen-api";
import type { PortalApiResult } from "@/lib/portal/api";

export type BullDossierContext = "portal" | "admin";

/** The breed picker's options. The portal names them with a slug; the admin options endpoint does not. */
export type BreedOption = { id: string; nameBn: string; nameEn: string };

export type ProviderOption = { id: string; name: string; nameBn: string | null; isActive: boolean };

export type DossierUpload = {
  fileId: string;
  widthPx: number | null;
  heightPx: number | null;
  sizeBytes: number | null;
  mimeType: string | null;
};

/** The admin read is the portal document plus the provider the bull belongs to. */
export type BullDossierView = BullDetail & {
  provider?: { id: string; name: string; nameBn: string | null };
};

export type DossierResult<T> = PortalApiResult<T>;

export type DossierCollections = {
  media?: BullMediaRow[];
  progeny?: BullProgenyRow[];
  events?: BullEventRow[];
};

export type BullDossierClient = {
  context: BullDossierContext;
  backHref: string;
  /** Where a bull lands once its first save returns an id. */
  editHref: (bullId: string) => string;
  /** Portal only: a bull the council verified is edited through a reviewed change request with a written reason. */
  proposesChange: boolean;
  /** Portal only: a draft can be sent to the council's verification queue. */
  canSubmit: boolean;
  /** Portal only: the provider is fixed by the session, so a new bull needs no provider field. */
  requiresProvider: boolean;
  load: (bullId: string) => Promise<DossierResult<BullDossierView>>;
  breeds: () => Promise<BreedOption[]>;
  /** Admin only: the full provider list, for the reassignment dropdown. Portal returns an empty list — a company
   * session can never change which provider it belongs to. */
  providers: () => Promise<ProviderOption[]>;
  /** Admin only: move a bull to a different provider. Portal refuses — the provider is fixed by its own session. */
  reassignProvider: (
    bullId: string,
    semenProviderId: string,
    reason: string,
    password: string,
  ) => Promise<DossierResult<{ semenProviderId: string }>>;
  create: (body: Record<string, unknown>) => Promise<DossierResult<{ bullId: string }>>;
  update: (bullId: string, body: Record<string, unknown>) => Promise<DossierResult<Record<string, unknown>>>;
  saveDossier: (bullId: string, body: DossierCollections) => Promise<DossierResult<unknown>>;
  submit: (bullId: string) => Promise<DossierResult<unknown>>;
  upload: (file: File, kind: BullMediaKind) => Promise<DossierResult<DossierUpload>>;
  mediaUrl: (fileId: string) => string;
};

/**
 * Admin calls throw (`readAdminJson` raises on a non-2xx body); the editor reads a result either way, so the throw
 * becomes a failure value with the backend's own message rather than a rejected promise inside a `void`ed handler.
 */
function asFailure(e: unknown): DossierResult<never> {
  const message =
    e instanceof Error && e.message.trim() ? e.message : "অনুরোধটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।";
  return { ok: false, code: "REQUEST_FAILED", message, status: 0 };
}

const adminJson = async <T,>(path: string, init?: RequestInit): Promise<T> =>
  readAdminJson<T>(
    await adminFetch(`/api/admin/${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    }),
  );

/**
 * Exchanges the admin's password for a step-up token.
 *
 * A wrong password is a 401 here, and `readAdminJson` treats every 401 as a dead session and signs the admin out, so
 * that one answer is read first. Any other response, a genuinely expired session included, goes the usual way.
 */
async function confirmAdminPassword(password: string): Promise<string> {
  const res = await adminFetch("/api/admin/auth/step-up", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (res.status === 401) {
    const body = (await res.clone().json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    if (body?.error?.code === "INVALID_CREDENTIALS") throw new Error(`INVALID_CREDENTIALS: ${body.error.message ?? ""}`);
  }
  return (await readAdminJson<{ token: string }>(res)).token;
}

/** The upload purposes the dossier's file gate matches a media row's kind against. Same three on both surfaces. */
const BULL_UPLOAD_PURPOSE: Record<BullMediaKind, "SEMEN_BULL_PHOTO" | "SEMEN_BULL_VIDEO" | "SEMEN_BULL_DOCUMENT"> = {
  PHOTO: "SEMEN_BULL_PHOTO",
  VIDEO: "SEMEN_BULL_VIDEO",
  DOCUMENT: "SEMEN_BULL_DOCUMENT",
};

const portalClient: BullDossierClient = {
  context: "portal",
  backHref: "/portal/semen/bulls",
  editHref: (bullId) => `/portal/semen/bulls/${bullId}`,
  proposesChange: true,
  canSubmit: true,
  requiresProvider: false,
  load: (bullId) => semenApi.bull(bullId),
  breeds: async () => {
    const r = await semenApi.breeds();
    return r.ok ? r.data.items.map(({ id, nameBn, nameEn }) => ({ id, nameBn, nameEn })) : [];
  },
  providers: async () => [],
  reassignProvider: async () => ({
    ok: false,
    code: "NOT_SUPPORTED",
    status: 0,
    message: "A company session cannot change which provider it belongs to.",
  }),
  create: (body) => semenApi.createBull(body, true),
  update: (bullId, body) => semenApi.updateBull(bullId, body),
  saveDossier: (bullId, body) => semenApi.saveBullDossier(bullId, body),
  submit: (bullId) => semenApi.submitBull(bullId),
  upload: async (file, kind) => {
    const r = await semenApi.uploadBullMedia(file, BULL_UPLOAD_PURPOSE[kind]);
    if (!r.ok) return r;
    return {
      ok: true,
      data: {
        fileId: r.data.fileId,
        widthPx: r.data.width,
        heightPx: r.data.height,
        sizeBytes: r.data.sizeBytes,
        mimeType: r.data.mimeType,
      },
    };
  },
  mediaUrl: (fileId) => semenApi.mediaUrl(fileId),
};

const adminClient: BullDossierClient = {
  context: "admin",
  backHref: "/admin/semen-bulls",
  editHref: (bullId) => `/admin/semen-bulls/${bullId}/edit`,
  proposesChange: false,
  canSubmit: false,
  requiresProvider: true,
  load: async (bullId) => {
    try {
      const data = await adminJson<BullDossierView>(`semen-portal/bulls/${encodeURIComponent(bullId)}`);
      return { ok: true, data };
    } catch (e) {
      return asFailure(e);
    }
  },
  breeds: async () => {
    try {
      const options = await adminJson<{ breeds: BreedOption[] }>("semen-portal/bulls/options");
      return options.breeds;
    } catch {
      return [];
    }
  },
  providers: async () => {
    try {
      const options = await adminJson<{ providers: ProviderOption[] }>("semen-portal/bulls/options");
      return options.providers;
    } catch {
      return [];
    }
  },
  reassignProvider: async (bullId, semenProviderId, reason, password) => {
    try {
      const token = await confirmAdminPassword(password);
      const data = await adminJson<{ semenProviderId: string }>(
        `semen-portal/bulls/${encodeURIComponent(bullId)}/provider`,
        {
          method: "PATCH",
          headers: { [ADMIN_STEP_UP_HEADER]: token },
          body: JSON.stringify({ semenProviderId, reason }),
        },
      );
      return { ok: true, data };
    } catch (e) {
      return asFailure(e);
    }
  },
  create: async (body) => {
    try {
      return { ok: true, data: await adminJson<{ bullId: string }>("semen-portal/bulls", {
        method: "POST",
        body: JSON.stringify(body),
      }) };
    } catch (e) {
      return asFailure(e);
    }
  },
  update: async (bullId, body) => {
    try {
      return { ok: true, data: await adminJson<Record<string, unknown>>(
        `semen-portal/bulls/${encodeURIComponent(bullId)}`,
        { method: "PATCH", body: JSON.stringify(body) },
      ) };
    } catch (e) {
      return asFailure(e);
    }
  },
  saveDossier: async (bullId, body) => {
    try {
      return { ok: true, data: await adminJson<unknown>(
        `semen-portal/bulls/${encodeURIComponent(bullId)}/dossier`,
        { method: "PUT", body: JSON.stringify(body) },
      ) };
    } catch (e) {
      return asFailure(e);
    }
  },
  submit: async () => ({
    ok: false,
    code: "NOT_SUPPORTED",
    status: 0,
    message: "An admin writes directly; there is no verification queue to send a bull to.",
  }),
  upload: async (file, kind) => {
    try {
      const uploaded = await uploadAdminSemenFileWithProgress({
        file,
        fileName: file.name,
        purpose: BULL_UPLOAD_PURPOSE[kind],
      });
      return {
        ok: true,
        data: {
          fileId: uploaded.fileId,
          widthPx: null,
          heightPx: null,
          sizeBytes: uploaded.sizeBytes ?? null,
          mimeType: uploaded.mimeType ?? null,
        },
      };
    } catch (e) {
      return asFailure(e);
    }
  },
  mediaUrl: (fileId) => `/api/admin/uploads/${encodeURIComponent(fileId)}`,
};

export const bullDossierClient = (context: BullDossierContext): BullDossierClient =>
  context === "admin" ? adminClient : portalClient;
