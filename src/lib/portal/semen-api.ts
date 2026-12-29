/**
 * Typed client for the semen company portal (`/api/portal/semen/**`).
 *
 * Shapes mirror the backend DTOs one-for-one; there is no mapping layer on purpose, so a field renamed in
 * `pranidoctor-backend/src/modules/portal` breaks the compiler here instead of rendering `undefined`.
 */
import { portalFetch, portalUpload, type PortalApiResult } from "./api";

const patch = <T,>(path: string, body: unknown) =>
  portalFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) });
const put = <T,>(path: string, body: unknown) =>
  portalFetch<T>(path, { method: "PUT", body: JSON.stringify(body) });
const post = <T,>(path: string, body?: unknown) =>
  portalFetch<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });

/** Every write that moves stock needs a key the server can recognise a retry by. */
export const idempotencyKey = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export type DashboardView = {
  organization: { nameBn: string; nameEn: string };
  moduleBlocked: string[];
  bulls: { total: number; approved: number; pending: number; draft: number };
  batches: { total: number; approved: number; expiringSoon: number };
  stock: { batchesWithStock: number; totalStraws: number };
  technicians: { active: number; invited: number };
  usage: { last30Days: number };
  alerts: { open: number };
  pendingChanges: number;
  pendingIssues: number;
};

/** A section the dossier is still missing, as the server names it. The key is stable; the labels are bilingual. */
export type DossierGap = { key: string; labelBn: string; labelEn: string };

export type BullRow = {
  bullId: string;
  code: string;
  name: string | null;
  nameBn: string | null;
  breedId: string | null;
  nationalRegistrationNo: string | null;
  sireId: string | null;
  status: string;
  needsHumanReview: boolean;
  healthCertCount: number;
  mediaCount: number;
  photoCount: number;
  progenyCount: number;
  eventCount: number;
  coverFileId: string | null;
  completionPercent: number;
  batchCount: number;
  producedTotal: number;
  centralBalance: number;
  dossierUpdatedAt: string | null;
  updatedAt: string;
};

export type BullMediaKind = "PHOTO" | "VIDEO" | "DOCUMENT";
export type BullMediaRole =
  | "COVER"
  | "GALLERY"
  | "PEDIGREE_CERTIFICATE"
  | "HEALTH_CERTIFICATE"
  | "GENOMIC_REPORT"
  | "OWNERSHIP_PROOF"
  | "PROGENY_PROOF"
  | "SHOW_AWARD";
export type BullEventKind =
  | "CALVING"
  | "BREEDING"
  | "HEALTH_TEST"
  | "VACCINATION"
  | "EVALUATION"
  | "SHOW"
  | "AWARD"
  | "RELOCATION"
  | "NOTE";

export type BullMediaRow = {
  /** Absent on a row the editor has not saved yet. */
  id?: string;
  kind: BullMediaKind;
  role: BullMediaRole;
  uploadedFileId: string;
  captionBn: string | null;
  captionEn: string | null;
  sortOrder: number;
  /** Server-owned. Read-only here: a company cannot approve its own photo. */
  moderationStatus: string;
  isPublic: boolean;
  widthPx: number | null;
  heightPx: number | null;
  sizeBytes: number | null;
  mimeType: string | null;
};

export type BullProgenyRow = {
  id?: string;
  sex: "MALE" | "FEMALE" | "UNKNOWN";
  code: string | null;
  name: string | null;
  birthDate: string | null;
  damTag: string | null;
  ownerName: string | null;
  upazila: string | null;
  district: string | null;
  dailyMilkLitres: number | null;
  lactationLitres: number | null;
  classification: string | null;
  notes: string | null;
  sortOrder: number;
};

export type BullEventRow = {
  id?: string;
  kind: BullEventKind;
  occurredOn: string;
  titleBn: string;
  titleEn: string | null;
  detailBn: string | null;
  detailEn: string | null;
  fileId: string | null;
};

/** The scalar half of a bull — every column the dossier editor writes. */
export type BullFields = {
  code: string;
  name: string | null;
  nameBn: string | null;
  breedId: string | null;
  breedNameBn: string | null;
  breedNameEn: string | null;
  birthDate: string | null;
  tagNo: string | null;
  colorMarkings: string | null;
  hornStatus: string | null;
  nationalRegistrationNo: string | null;
  registrationBody: string | null;
  registrationDate: string | null;
  pedigree: unknown;
  sireId: string | null;
  sireName: string | null;
  sireBreed: string | null;
  sireRegistrationNo: string | null;
  paternalGrandsireName: string | null;
  paternalGranddamName: string | null;
  damId: string | null;
  damName: string | null;
  damBreed: string | null;
  damRegistrationNo: string | null;
  damSireName: string | null;
  damLactationCount: number | null;
  maternalGranddamName: string | null;
  damDailyMilkLitres: number | null;
  damTotalMilkLitres: number | null;
  damFatPercent: number | null;
  damProteinPercent: number | null;
  birthWeightKg: number | null;
  currentWeightKg: number | null;
  heightAtWithersCm: number | null;
  bodyLengthCm: number | null;
  heartGirthCm: number | null;
  bodyConditionScore: number | null;
  conceptionRatePercent: number | null;
  easeOfCalvingScore: number | null;
  stillbirthRatePercent: number | null;
  repeatBreedingPercent: number | null;
  inbreedingCoeffPercent: number | null;
  geneticEvaluation: unknown;
  countryOfOrigin: string | null;
  studName: string | null;
  importerName: string | null;
  bloodline: string | null;
  semenType: string | null;
  taglineBn: string | null;
  taglineEn: string | null;
  summaryBn: string | null;
  summaryEn: string | null;
  descriptionBn: string | null;
  descriptionEn: string | null;
  certifyingBody: string | null;
  certificationDate: string | null;
};

export type BullDetail = {
  bull: BullFields & {
    bullId: string;
    status: string;
    needsHumanReview: boolean;
    verifiedAt: string | null;
    healthCertFileIds: string[];
    dossierUpdatedAt: string | null;
    updatedAt: string;
    createdAt: string;
    batchCount: number;
    producedTotal: number;
    centralBalance: number;
    mediaCount: number;
    progenyCount: number;
    eventCount: number;
    coverFileId: string | null;
    completionPercent: number;
    gaps: DossierGap[];
    /** True for DRAFT and PENDING_VERIFICATION: the row is written in place rather than proposed. */
    editable: boolean;
  };
  media: (BullMediaRow & { id: string; createdAt: string })[];
  progeny: (BullProgenyRow & { id: string })[];
  events: (BullEventRow & { id: string })[];
  batches: { batchId: string; batchNo: string; producedOn: string | null; expiresOn: string | null; strawsTotal: number | null; balance: number; status: string }[];
  publication: { isApproved: boolean; publishedAt: string | null; heroFileId: string | null } | null;
  pendingChangeId: string | null;
};

export type BullBreed = { id: string; slug: string; nameBn: string; nameEn: string };

export type BullUploadResult = {
  fileId: string;
  purpose: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
};

export type BatchRow = {
  batchId: string;
  batchNo: string;
  bullId: string | null;
  bullCode: string | null;
  producedOn: string | null;
  expiresOn: string | null;
  strawsTotal: number | null;
  producedTotal: number;
  balance: number;
  status: string;
  origin: string;
};

export type BatchDetail = BatchRow & { pendingChangeId?: string | null; bullName?: string | null };

export type ProductionSummary = {
  months: { month: string; total: number; byBull: { bullId: string | null; bullCode: string | null; straws: number; batches: number }[] }[];
};

export type StockRow = {
  batchId: string;
  batchNo: string;
  bullId: string | null;
  bullCode: string | null;
  balance: number;
  expiresOn: string | null;
  status: string;
  producedTotal: number;
  issuedTotal: number;
};

export type LedgerRow = {
  movementId: string;
  batchId: string;
  batchNo: string;
  bullCode: string | null;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  actorUserId: string;
  actorRole: string;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
};

export type TechnicianRisk = "EMPTY" | "LOW" | "EXPIRING" | "IDLE" | "DISPUTE" | "IN_TRANSIT";

/** One row of the field-team register. Mirrors `TechnicianConsoleRow` in the backend, field for field. */
export type TechnicianRow = {
  linkId: string;
  status: string;
  internalCode: string | null;
  displayName: string | null;
  upazila: string | null;
  district: string | null;
  unionOrArea: string | null;
  technicianStatus: string;
  ratingAvg: number;
  invitedAt: string;
  appliedAt: string | null;
  acceptedAt: string | null;
  endedAt: string | null;
  applicationNote: string | null;
  note: string | null;
  strawsOnHand: number;
  reservedOnHand: number;
  bullsHeld: number;
  lowBulls: number;
  expiringStraws: number;
  services30d: number;
  lastServiceAt: string | null;
  lastIssueAt: string | null;
  lastActiveAt: string | null;
  openIssues: number;
  openIssueStraws: number;
  disputedIssues: number;
  risks: TechnicianRisk[];
};

export type TechnicianStatusFilter = "ACTIVE" | "INVITED" | "REQUESTED" | "ENDED" | "SUSPENDED";
export type TechnicianStockFilter = "OK" | "LOW" | "EMPTY";
export type TechnicianActivityFilter = "TODAY" | "7D" | "30D" | "IDLE_14D";

export type TechnicianFilters = {
  status?: TechnicianStatusFilter;
  q?: string;
  district?: string;
  upazila?: string;
  stock?: TechnicianStockFilter;
  activity?: TechnicianActivityFilter;
  bullId?: string;
  hasOpenIssue?: boolean;
  page?: number;
  pageSize?: number;
};

export type TechnicianListPage = {
  items: TechnicianRow[];
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
  facets: { districts: string[]; upazilas: string[] };
  counts: { active: number; invited: number; requested: number };
};

/** The KPI strip: every number a company rep checks before deciding where to spend the morning. */
export type TechnicianSummary = {
  active: number;
  invited: number;
  requested: number;
  ended: number;
  suspended: number;
  oldestInviteDays: number | null;
  strawsInField: number;
  bullsOutOfStock: number;
  lowStockTechnicians: number;
  emptyTechnicians: number;
  idleTechnicians: number;
  expiringLots: number;
  expiringStraws: number;
  openConsignments: number;
  openConsignmentStraws: number;
  pendingRequests: number;
};

export type HoldingLot = {
  lotId: string;
  batchId: string | null;
  batchNo: string | null;
  bullId: string | null;
  bullCode: string | null;
  bullName: string | null;
  expiresOn: string | null;
  daysToExpiry: number | null;
  onHand: number;
  reserved: number;
  used: number;
  minStockAlert: number | null;
  state: "OK" | "LOW" | "EMPTY" | "EXPIRING";
};

export type ConsignmentRow = {
  issueId: string;
  batchId: string;
  batchNo: string;
  bullCode: string | null;
  quantityIssued: number;
  quantityConfirmed: number | null;
  shortfall: number | null;
  status: string;
  issuedAt: string;
  confirmedAt: string | null;
  disputeReason: string | null;
  note: string | null;
};

export type TechnicianActivityRow = {
  serviceDate: string;
  upazila: string | null;
  breed: string | null;
  bullCode: string | null;
  batchNo: string | null;
  straws: number;
  pregnancy: "CONFIRMED" | "NOT_PREGNANT" | "UNKNOWN";
};

export type TechnicianLedgerRow = {
  movementId: string;
  lotId: string | null;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  actorRole: string;
  createdAt: string;
};

export type TechnicianRequestRow = {
  requestId: string;
  linkId: string;
  technicianName: string | null;
  kind: string;
  reason: string;
  status: string;
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
};

export type TechnicianDetail = {
  link: TechnicianRow;
  identity: {
    userId: string;
    email: string | null;
    phone: string | null;
    presentAddress: string | null;
    district: string | null;
    upazila: string | null;
    unionOrArea: string | null;
    certification: string | null;
    certificateNumber: string | null;
    experienceYears: number | null;
    serviceFeeBdt: number | null;
    acceptsEmergency: boolean;
    providerStatus: string;
    technicianStatus: string;
    createdAt: string;
  };
  holdings: HoldingLot[];
  consignments: ConsignmentRow[];
  activity: TechnicianActivityRow[];
  activityTruncated: boolean;
  ledger: TechnicianLedgerRow[];
  requests: TechnicianRequestRow[];
};

/** One bull-and-batch row of the stock matrix: what the company holds, what is out in the field, who holds it. */
export type HoldingsMatrixRow = {
  bullId: string | null;
  bullCode: string | null;
  bullName: string | null;
  batchId: string;
  batchNo: string;
  expiresOn: string | null;
  central: number;
  inField: number;
  expiringIn30: number;
  used30d: number;
  holders: { linkId: string; technicianName: string | null; internalCode: string | null; onHand: number }[];
  state: "OK" | "OUT_OF_STOCK" | "EXPIRING" | "EMPTY_IN_FIELD";
};

export type HoldingsMatrixFilters = {
  bullId?: string;
  batchId?: string;
  district?: string;
  state?: HoldingsMatrixRow["state"];
  page?: number;
  pageSize?: number;
};

/** One listing of a bull: what it costs, whether it is approved, and whether a technician can book it today. */
export type BullControlTemplate = {
  templateId: string;
  internalName: string;
  productKind: string;
  approvalStatus: string;
  isActive: boolean;
  bookable: boolean;
  pendingReview: boolean;
  basePrice: number;
  offerPrice: number | null;
  discountPercent: number | null;
  effectivePrice: number;
  technicianCount: number;
};

export type BullControlBatch = {
  batchId: string;
  batchNo: string;
  status: string;
  expiresOn: string | null;
  central: number;
  inField: number;
  expiringIn30: number;
  used30d: number;
  holders: { linkId: string; technicianName: string | null; internalCode: string | null; onHand: number }[];
};

export type BullControlState = "OK" | "OUT_OF_STOCK" | "EXPIRING" | "EMPTY_IN_FIELD";

/** Everything about one bull in one row: its listings, its central stock, its field holdings and its usage. */
export type BullControlRow = {
  bullId: string | null;
  bullCode: string | null;
  bullName: string | null;
  bullNameBn: string | null;
  bullStatus: string | null;
  breedName: string | null;
  semenType: string | null;
  templates: BullControlTemplate[];
  batches: BullControlBatch[];
  central: number;
  inField: number;
  expiringIn30: number;
  used30d: number;
  state: BullControlState;
  listed: boolean;
  bookable: boolean;
};

export type BullControlView = {
  rows: BullControlRow[];
  /** Batches that name no bull: their straws are counted here and nowhere else. */
  unassigned: BullControlRow | null;
  openAlerts: number;
  alertsAttributableToBull: false;
  truncated: boolean;
  /** Only the single-bull read fills this: the listings that could still be pointed at a bull. */
  linkableTemplates: { templateId: string; internalName: string; approvalStatus: string; bookable: boolean }[];
};

export type IssueRow = {
  issueId: string;
  linkId: string;
  batchId: string;
  batchNo: string;
  bullCode: string | null;
  quantityIssued: number;
  quantityConfirmed: number | null;
  status: string;
  issuedAt: string;
  confirmedAt: string | null;
  disputeReason: string | null;
  note: string | null;
  technicianName: string | null;
};

export type LiveUsageRow = {
  serviceDate: string;
  upazila: string | null;
  breed: string | null;
  bullCode: string | null;
  batchNo: string | null;
  straws: number;
  pregnancy: "CONFIRMED" | "NOT_PREGNANT" | "UNKNOWN";
  technicianName: string | null;
};

export type AggregateUsageRow = {
  periodMonth: string;
  upazilaKey: string;
  breedKey: string;
  bullId: string;
  serviceCount: number | null;
  suppressed: boolean;
};

export type MemberRow = {
  memberId: string;
  userId: string;
  email: string;
  orgRole: string;
  preset: string | null;
  presetLabelBn: string | null;
  presetLabelEn: string | null;
  extraPermissions: string[];
  deniedPermissions: string[];
  /** What the guard will actually allow: role defaults, plus extras, minus denials, minus the type rules and ceiling. */
  effectivePermissions: string[];
  isActive: boolean;
  acceptedAt: string | null;
  lastLoginAt: string | null;
  invitedAt: string;
};

export type InviteRow = {
  inviteId: string;
  email: string;
  orgRole: string;
  preset: string | null;
  expiresAt: string;
  createdAt: string;
  sendCount: number;
  lastSentAt: string | null;
  expired: boolean;
};

export type MembersView = {
  members: MemberRow[];
  invites: InviteRow[];
  maxMembers: number;
  activeCount: number;
  activeAdminCount: number;
  permissionCeiling: string[];
  presets: { key: string; labelBn: string; labelEn: string; permissions: readonly string[] }[];
  permissions: readonly string[];
  /** Permissions this organisation type may assign at all, and the ones it can never hold. */
  assignablePermissions: readonly string[];
  forbiddenPermissions: readonly string[];
  organizationType: string;
};

export type AlertRow = {
  alertId: string;
  kind: string;
  state: string;
  subject: string;
  createdAt: string;
  resolvedAt: string | null;
  dedupeKey: string;
};

export type ChangeRow = {
  changeId: string;
  targetType: string;
  targetId: string;
  reviewKind: string;
  reason: string;
  status: string;
  proposed: unknown;
  before: unknown;
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
};

export type StockResult = {
  movementId: string;
  organizationId: string;
  batchId: string;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  replayed: boolean;
};

export type Page<T> = { items: T[]; total: number };

export const semenApi = {
  dashboard: () => portalFetch<DashboardView>("semen/dashboard"),

  bulls: (query: { status?: string; q?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (query.status) params.set("status", query.status);
    if (query.q) params.set("q", query.q);
    if (query.page) params.set("page", String(query.page));
    const suffix = params.toString();
    return portalFetch<{ items: BullRow[]; total: number; page: number; pageSize: number }>(
      `semen/bulls${suffix ? `?${suffix}` : ""}`,
    );
  },
  bull: (bullId: string) => portalFetch<BullDetail>(`semen/bulls/${encodeURIComponent(bullId)}`),
  /** `asDraft` keeps the bull out of the verification queue: the editor's first save on a half-filled record. */
  createBull: (body: Record<string, unknown>, asDraft = false) =>
    post<{ bullId: string; status: string }>(`semen/bulls${asDraft ? "?draft=1" : ""}`, body),
  /** Draft and pending bulls are corrected in place; approved bulls become a change request. Same call either way. */
  updateBull: (bullId: string, body: Record<string, unknown>) =>
    patch<{ bullId: string } | { changeId: string }>(`semen/bulls/${encodeURIComponent(bullId)}`, body),
  /** DRAFT (or a rejected bull being fixed) → the council's verification queue. Fails with the gaps it wants. */
  submitBull: (bullId: string) =>
    post<{ bullId: string; status: string }>(`semen/bulls/${encodeURIComponent(bullId)}/submit`, {}),
  /** Media, progeny and the timeline saved as one document. An omitted collection is left untouched. */
  saveBullDossier: (
    bullId: string,
    body: { media?: BullMediaRow[]; progeny?: BullProgenyRow[]; events?: BullEventRow[] },
  ) => put<{ media: number; progeny: number; events: number; removed: number }>(
    `semen/bulls/${encodeURIComponent(bullId)}/dossier`,
    body,
  ),
  bullDossier: (bullId: string) =>
    portalFetch<{ media: BullDetail["media"]; progeny: BullDetail["progeny"]; events: BullDetail["events"] }>(
      `semen/bulls/${encodeURIComponent(bullId)}/dossier`,
    ),
  breeds: () => portalFetch<{ items: BullBreed[] }>("semen/breeds"),
  /** One file for a bull dossier. The bytes decide the type; the purpose decides the size ceiling. */
  uploadBullMedia: (file: File, purpose: "SEMEN_BULL_PHOTO" | "SEMEN_BULL_VIDEO" | "SEMEN_BULL_DOCUMENT") => {
    const form = new FormData();
    form.set("purpose", purpose);
    form.set("file", file);
    return portalUpload<BullUploadResult>("semen/media/upload", form);
  },
  /** Same-origin preview URL. The browser sends the portal cookie; the route is org-scoped server-side. */
  mediaUrl: (fileId: string) => `/api/portal/semen/media/${encodeURIComponent(fileId)}`,

  batches: (query: { status?: string; bullId?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (query.status) params.set("status", query.status);
    if (query.bullId) params.set("bullId", query.bullId);
    if (query.page) params.set("page", String(query.page));
    const suffix = params.toString();
    return portalFetch<{ items: BatchRow[]; total: number; page: number; pageSize: number }>(
      `semen/batches${suffix ? `?${suffix}` : ""}`,
    );
  },
  batch: (batchId: string) => portalFetch<BatchDetail>(`semen/batches/${encodeURIComponent(batchId)}`),
  createBatch: (body: Record<string, unknown>) => post<{ batchId: string }>("semen/batches", body),
  updateBatch: (batchId: string, body: Record<string, unknown>) =>
    patch<{ batchId: string } | { changeId: string }>(`semen/batches/${encodeURIComponent(batchId)}`, body),
  production: (months = 6) => portalFetch<ProductionSummary>(`semen/production?months=${months}`),

  stock: () => portalFetch<{ items: StockRow[]; totalStraws: number }>("semen/stock"),
  ledger: (query: { batchId?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (query.batchId) params.set("batchId", query.batchId);
    if (query.page) params.set("page", String(query.page));
    const suffix = params.toString();
    return portalFetch<{ items: LedgerRow[]; total: number; page: number; pageSize: number }>(
      `semen/stock/ledger${suffix ? `?${suffix}` : ""}`,
    );
  },
  produce: (body: { batchId: string; straws: number; reason: string }) =>
    post<StockResult>("semen/stock/production", { ...body, idempotencyKey: idempotencyKey("produce") }),
  correct: (body: { batchId: string; straws: number; direction: "IN" | "OUT"; reason: string }) =>
    post<StockResult>("semen/stock/correction", { ...body, idempotencyKey: idempotencyKey("correct") }),
  writeOff: (body: { batchId: string; straws: number; kind: "EXPIRED" | "DAMAGED"; reason: string }) =>
    post<StockResult>("semen/stock/write-off", { ...body, idempotencyKey: idempotencyKey("writeoff") }),

  technicians: (filters: TechnicianFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.q) params.set("q", filters.q);
    if (filters.district) params.set("district", filters.district);
    if (filters.upazila) params.set("upazila", filters.upazila);
    if (filters.stock) params.set("stock", filters.stock);
    if (filters.activity) params.set("activity", filters.activity);
    if (filters.bullId) params.set("bullId", filters.bullId);
    if (filters.hasOpenIssue) params.set("hasOpenIssue", "true");
    if (filters.page) params.set("page", String(filters.page));
    if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
    const suffix = params.toString();
    return portalFetch<TechnicianListPage>(`semen/technicians${suffix ? `?${suffix}` : ""}`);
  },
  technicianSummary: () => portalFetch<TechnicianSummary>("semen/technicians/summary"),
  technician: (linkId: string) =>
    portalFetch<TechnicianDetail>(`semen/technicians/${encodeURIComponent(linkId)}`),
  updateTechnician: (linkId: string, body: { internalCode?: string | null; note?: string | null }) =>
    patch<{ linkId: string }>(`semen/technicians/${encodeURIComponent(linkId)}`, body),
  inviteTechnician: (body: { technicianEmail?: string; technicianUserId?: string; internalCode?: string; note?: string }) =>
    post<{ linkId: string }>("semen/technicians", body),
  endLink: (linkId: string, reason: string) =>
    post<{ linkId: string }>(`semen/technicians/${encodeURIComponent(linkId)}/end`, { reason }),
  respondToApplication: (linkId: string, accept: boolean, reason?: string) =>
    post<{ linkId: string; status: string }>(`semen/technicians/${encodeURIComponent(linkId)}/application`, { accept, reason }),
  requestSuspension: (linkId: string, reason: string) =>
    post<{ requestId: string }>(`semen/technicians/${encodeURIComponent(linkId)}/suspend`, { reason }),
  requestRemoval: (linkId: string, reason: string) =>
    post<{ requestId: string }>(`semen/technicians/${encodeURIComponent(linkId)}/delete`, { reason }),
  technicianRequests: (linkId?: string) =>
    portalFetch<{ items: TechnicianRequestRow[]; pending: number }>(
      `semen/technicians/requests${linkId ? `?linkId=${encodeURIComponent(linkId)}` : ""}`,
    ),
  withdrawRequest: (requestId: string, reason: string) =>
    post<{ requestId: string }>(`semen/technicians/requests/${encodeURIComponent(requestId)}/withdraw`, { reason }),
  holdings: (filters: HoldingsMatrixFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.bullId) params.set("bullId", filters.bullId);
    if (filters.batchId) params.set("batchId", filters.batchId);
    if (filters.district) params.set("district", filters.district);
    if (filters.state) params.set("state", filters.state);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
    const suffix = params.toString();
    return portalFetch<{ items: HoldingsMatrixRow[]; total: number; page: number; pageSize: number }>(
      `semen/technicians/holdings${suffix ? `?${suffix}` : ""}`,
    );
  },
  /** The CSV is a download, so it goes through the raw fetch rather than the JSON client. */
  holdingsExportUrl: (filters: HoldingsMatrixFilters = {}) => {    const params = new URLSearchParams();
    if (filters.bullId) params.set("bullId", filters.bullId);
    if (filters.batchId) params.set("batchId", filters.batchId);
    if (filters.district) params.set("district", filters.district);
    if (filters.state) params.set("state", filters.state);
    const suffix = params.toString();
    return `/api/portal/semen/technicians/holdings/export${suffix ? `?${suffix}` : ""}`;
  },
  /** The per-bull control register: listings, central stock, field holdings and 30-day usage, one row per bull. */
  bullsControl: (filters: { q?: string; state?: BullControlState } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.state) params.set("state", filters.state);
    const suffix = params.toString();
    return portalFetch<BullControlView>(`semen/bulls/control${suffix ? `?${suffix}` : ""}`);
  },
  bullControl: (bullId: string) =>
    portalFetch<BullControlView>(`semen/bulls/${encodeURIComponent(bullId)}/control`),
  /** Points one of the company's own listings at one of its own bulls, or clears the link with null. */
  setTemplateBull: (templateId: string, bullId: string | null) =>
    post<{ templateId: string; bullId: string | null; bullCode: string | null }>(
      `semen/templates/${encodeURIComponent(templateId)}/bull`,
      { bullId },
    ),
  returnStock: (linkId: string, body: { batchId: string; straws: number; reason: string }) =>    post<{ lotId: string; companyBalanceAfter: number; onHand: number }>(
      `semen/technicians/${encodeURIComponent(linkId)}/return`,
      { ...body, idempotencyKey: idempotencyKey("return") },
    ),
  issues: (query: { status?: string; linkId?: string } = {}) => {
    const params = new URLSearchParams();
    if (query.status) params.set("status", query.status);
    if (query.linkId) params.set("linkId", query.linkId);
    const suffix = params.toString();
    return portalFetch<Page<IssueRow>>(`semen/technicians/issues${suffix ? `?${suffix}` : ""}`);
  },
  issue: (issueId: string) => portalFetch<IssueRow>(`semen/technicians/issues/${encodeURIComponent(issueId)}`),
  createIssue: (body: { linkId: string; batchId: string; straws: number; note?: string }) =>
    post<{ issueId: string; status: string; quantityIssued: number }>("semen/technicians/issues", { ...body, idempotencyKey: idempotencyKey("issue") }),
  cancelIssue: (issueId: string, reason: string) =>
    post<{ issueId: string }>(`semen/technicians/issues/${encodeURIComponent(issueId)}/cancel`, { reason }),

  usageLive: (query: { from?: string; to?: string } = {}) => {
    const params = new URLSearchParams();
    if (query.from) params.set("from", query.from);
    if (query.to) params.set("to", query.to);
    const suffix = params.toString();
    return portalFetch<{ rows: LiveUsageRow[]; total: number; truncated: boolean; from: string; to: string }>(
      `semen/usage/live${suffix ? `?${suffix}` : ""}`,
    );
  },
  usageAggregate: (month?: string) =>
    portalFetch<{ rows: AggregateUsageRow[]; total: number | null; month: string | null }>(
      `semen/usage/aggregate${month ? `?month=${encodeURIComponent(month)}` : ""}`,
    ),

  members: () => portalFetch<MembersView>("semen/members"),
  inviteMember: (body: { email: string; preset?: string; orgRole?: string; internalNote?: string }) =>
    post<{ inviteId: string }>("semen/members", body),
  updateMember: (memberId: string, body: Record<string, unknown>) =>
    patch<{ memberId: string }>(`semen/members/${encodeURIComponent(memberId)}`, body),
  setMemberActive: (memberId: string, active: boolean, reason?: string) =>
    post<{ memberId: string; isActive: boolean }>(`semen/members/${encodeURIComponent(memberId)}/${active ? "activate" : "deactivate"}`, reason ? { reason } : {}),
  revokeSessions: (memberId: string) =>
    post<{ revoked: number }>(`semen/members/${encodeURIComponent(memberId)}/revoke-sessions`, {}),
  /** Mails a fresh invitation link; the previous link stops working in the same write. */
  resendInvite: (inviteId: string, reason?: string) =>
    post<{ inviteId: string }>(`semen/members/invites/${encodeURIComponent(inviteId)}/resend`, reason ? { reason } : {}),
  /** Withdraws a pending invitation so the link already in the inbox stops working. */
  revokeInvite: (inviteId: string, reason?: string) =>
    post<{ inviteId: string }>(`semen/members/invites/${encodeURIComponent(inviteId)}/revoke`, reason ? { reason } : {}),
  /** Sends one member a password-reset link (hashed, single-use, 30 minutes). */
  sendResetLink: (memberId: string) =>
    post<{ sent: boolean; email: string }>(`semen/members/${encodeURIComponent(memberId)}/reset-password`, {}),

  alerts: (query: { state?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (query.state) params.set("state", query.state);
    if (query.page) params.set("page", String(query.page));
    const suffix = params.toString();
    return portalFetch<{ items: AlertRow[]; openCount: number; total: number }>(
      `semen/alerts${suffix ? `?${suffix}` : ""}`,
    );
  },
  acknowledgeAlert: (alertId: string) =>
    post<{ alertId: string; state: string }>(`semen/alerts/${encodeURIComponent(alertId)}/ack`, {}),

  changes: (status?: string) =>
    portalFetch<{ items: ChangeRow[]; pending: number }>(`semen/changes${status ? `?status=${status}` : ""}`),
};

export type { PortalApiResult };
