"use client";

/**
 * The breeding-bull dossier editor.
 *
 * One bull is one document: identity, pedigree, conformation, proof of performance, progeny, the record book, media
 * and the consumer copy. The sections are the sections a studbook page is read in, not the order the columns happen
 * to sit in the table.
 *
 * The same component serves the company portal and the platform admin; `context` selects the data source (see
 * `lib/semen/bull-dossier-client`). Two behaviours live behind one Save, decided by the record's state rather than
 * by the button: on the portal a draft or pending bull is written in place while an approved bull becomes a change
 * request the council reviews; on the admin surface every save is direct, so no reason field appears there. The
 * form does not pretend otherwise — the banner and the reason field say which one this is.
 */
import { ArrowLeft, Check, ClipboardList, Image as ImageIcon, Save, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { cn } from "@/lib/cn";
import {
  BULL_COPY_SECTION,
  BULL_DETAIL_SECTIONS,
  buildBullScalarPatch,
  bullDraftFrom,
  bullFieldLabelKey,
  type BullDraft,
  type BullFieldSection,
  type BullFieldSpec,
} from "@/lib/semen/bull-fields";
import { bullDossierClient, type BreedOption, type BullDossierContext, type ProviderOption } from "@/lib/semen/bull-dossier-client";
import type { BullDossierView } from "@/lib/semen/bull-dossier-client";
import type { BullEventRow, BullMediaRow, BullProgenyRow } from "@/lib/portal/semen-api";

import { ReassignProviderModal } from "@/components/admin/semen/ReassignProviderModal";

import { usePortalPermission } from "./SemenPageFrame";
import { BullMediaManager } from "./BullMediaManager";
import { Alert, Card, Field, Loading, StatusPill, inputClass, selectClass } from "@/components/portal/portal-ui";

type Section = BullFieldSection & {
  icon: "identity" | "pedigree" | "body" | "proof" | "progeny" | "history" | "media" | "copy";
};

/**
 * The shared column sections plus the three child-table panels this editor owns. The panels carry no fields of
 * their own — progeny, the record book and media are separate tables with their own editors further down.
 */
const SECTIONS: readonly Section[] = [
  ...BULL_DETAIL_SECTIONS.map((section) => ({ ...section, icon: section.id as Section["icon"] })),
  { id: "progeny", titleKey: "portal.bulls.secProgeny", blurbKey: "portal.bulls.secProgenyBlurb", icon: "progeny", fields: [] },
  { id: "history", titleKey: "portal.bulls.secHistory", blurbKey: "portal.bulls.secHistoryBlurb", icon: "history", fields: [] },
  { id: "media", titleKey: "portal.bulls.secMedia", blurbKey: "portal.bulls.secMediaBlurb", icon: "media", fields: [] },
  { ...BULL_COPY_SECTION, icon: "copy" },
];

type PedigreeNodes = Record<string, BullDraft>;

const PEDIGREE_NODES: readonly { key: string; labelKey: AdminMessageKey }[] = [
  { key: "sire", labelKey: "portal.bulls.tree.sire" },
  { key: "dam", labelKey: "portal.bulls.tree.dam" },
  { key: "paternalGrandsire", labelKey: "portal.bulls.tree.paternalGrandsire" },
  { key: "paternalGranddam", labelKey: "portal.bulls.tree.paternalGranddam" },
  { key: "maternalGrandsire", labelKey: "portal.bulls.tree.maternalGrandsire" },
  { key: "maternalGranddam", labelKey: "portal.bulls.tree.maternalGranddam" },
];

const NODE_FIELDS: readonly { key: string; labelKey: AdminMessageKey }[] = [
  { key: "name", labelKey: "portal.bulls.tree.nodeName" },
  { key: "code", labelKey: "portal.bulls.tree.nodeCode" },
  { key: "breed", labelKey: "portal.bulls.tree.nodeBreed" },
  { key: "registrationNo", labelKey: "portal.bulls.tree.nodeReg" },
  { key: "origin", labelKey: "portal.bulls.tree.nodeOrigin" },
];

type Trait = { code: string; label: string; value: string; unit: string; reliability: string };

const emptyTrait = (): Trait => ({ code: "", label: "", value: "", unit: "", reliability: "" });

const SECTION_ICON: Record<Section["icon"], ReactNode> = {
  identity: <ClipboardList size={14} aria-hidden="true" />,
  pedigree: <ClipboardList size={14} aria-hidden="true" />,
  body: <ClipboardList size={14} aria-hidden="true" />,
  proof: <Check size={14} aria-hidden="true" />,
  progeny: <ClipboardList size={14} aria-hidden="true" />,
  history: <ClipboardList size={14} aria-hidden="true" />,
  media: <ImageIcon size={14} aria-hidden="true" />,
  copy: <ClipboardList size={14} aria-hidden="true" />,
};

export function BullDossierEditor({
  bullId,
  context = "portal",
  semenProviderId,
}: Readonly<{ bullId?: string; context?: BullDossierContext; semenProviderId?: string }>) {
  const { t } = useAdminI18n();
  const router = useRouter();
  const source = bullDossierClient(context);
  // Called unconditionally (hooks rule); outside the portal shell it is false, so the admin context overrides it.
  const portalCanEdit = usePortalPermission("semen.bulls.edit");
  const isAdmin = source.context === "admin";

  const [detail, setDetail] = useState<BullDossierView | null>(null);
  const [breeds, setBreeds] = useState<BreedOption[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<BullDraft>({ code: "" });
  const [tree, setTree] = useState<PedigreeNodes>({});
  const [traits, setTraits] = useState<Trait[]>([]);
  const [evalMeta, setEvalMeta] = useState({ provider: "", testDate: "", referencePopulation: "" });
  const [media, setMedia] = useState<BullMediaRow[]>([]);
  const [progeny, setProgeny] = useState<BullProgenyRow[]>([]);
  const [events, setEvents] = useState<BullEventRow[]>([]);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<null | "save" | "submit">(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [active, setActive] = useState<string>("identity");

  // Reassignment is its own small, audited action — a separate control and a separate confirm step from the
  // dossier's general Save, not a field folded into the scalar-correction diff.
  const [providerOptions, setProviderOptions] = useState<ProviderOption[]>([]);
  const [reassignTarget, setReassignTarget] = useState<ProviderOption | null>(null);

  useEffect(() => {
    let alive = true;
    void source.breeds().then((items) => {
      if (alive) setBreeds(items);
    });
    return () => {
      alive = false;
    };
  }, [source]);

  useEffect(() => {
    if (!isAdmin || !bullId) return;
    let alive = true;
    void source.providers().then((items) => {
      if (alive) setProviderOptions(items);
    });
    return () => {
      alive = false;
    };
  }, [isAdmin, bullId, source]);

  /** Resolves to the message to show in the dialog, or null once the move is saved. */
  async function submitReassign(moveReason: string, password: string) {
    if (!bullId || !reassignTarget) return null;
    const r = await source.reassignProvider(bullId, reassignTarget.id, moveReason, password);
    if (!r.ok) return r.message;
    const fresh = await source.load(bullId);
    // Only the record is refreshed, not the form: unsaved edits elsewhere in the dossier must survive the move.
    if (fresh.ok) setDetail(fresh.data);
    else setDetail((d) => (d ? { ...d, provider: reassignTarget } : d));
    setReassignTarget(null);
    setNotice(t("portal.bulls.reassignDone"));
    return null;
  }

  const hydrate = useCallback((data: BullDossierView) => {
    setDetail(data);
    setDraft(bullDraftFrom(data.bull as unknown as Record<string, unknown>));
    setMedia(data.media);
    setProgeny(data.progeny);
    setEvents(data.events);

    const pedigree = data.bull.pedigree as
      | (Record<string, unknown> & { greatGrandparents?: unknown })
      | null;
    const nextTree: PedigreeNodes = {};
    for (const node of PEDIGREE_NODES) {
      const value = (pedigree?.[node.key] ?? {}) as Record<string, unknown>;
      nextTree[node.key] = Object.fromEntries(
        NODE_FIELDS.map((f) => [f.key, value[f.key] === undefined || value[f.key] === null ? "" : String(value[f.key])]),
      );
    }
    setTree(nextTree);

    const evaluation = data.bull.geneticEvaluation as
      | { provider?: string; testDate?: string; referencePopulation?: string; traits?: unknown[] }
      | null;
    setEvalMeta({
      provider: evaluation?.provider ?? "",
      testDate: evaluation?.testDate ?? "",
      referencePopulation: evaluation?.referencePopulation ?? "",
    });
    setTraits(
      Array.isArray(evaluation?.traits)
        ? (evaluation.traits as Record<string, unknown>[]).map((t) => ({
            code: t.code === undefined || t.code === null ? "" : String(t.code),
            label: t.label === undefined || t.label === null ? "" : String(t.label),
            value: t.value === undefined || t.value === null ? "" : String(t.value),
            unit: t.unit === undefined || t.unit === null ? "" : String(t.unit),
            reliability:
              t.reliability === undefined || t.reliability === null ? "" : String(t.reliability),
          }))
        : [],
    );
  }, []);

  useEffect(() => {
    if (!bullId) return;
    let alive = true;
    void source.load(bullId).then((r) => {
      if (!alive) return;
      if (r.ok) {
        hydrate(r.data);
        setLoadError(null);
      } else {
        setLoadError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [bullId, hydrate, source]);

  const readOnly = isAdmin ? false : !portalCanEdit;
  const editable = detail === null || detail.bull.editable;

  const sections = useMemo(() => SECTIONS, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      { rootMargin: "-120px 0px -60% 0px", threshold: [0, 1] },
    );
    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  /** Only what actually changed goes to the server, so a save never invents a difference to review. */
  function buildScalarPatch(): { patch: Record<string, unknown>; invalid: string | null; invalidTrait?: string } {
    const base = detail ? bullDraftFrom(detail.bull as unknown as Record<string, unknown>) : null;
    const scalar = buildBullScalarPatch(draft, base);
    const patch = scalar.patch;
    if (scalar.invalidField) return { patch, invalid: scalar.invalidField };

    const treePayload: Record<string, Record<string, string>> = {};
    for (const node of PEDIGREE_NODES) {
      const nodeDraft = tree[node.key] ?? {};
      const filled = Object.fromEntries(Object.entries(nodeDraft).filter(([, v]) => v.trim() !== ""));
      if (Object.keys(filled).length > 0) treePayload[node.key] = filled;
    }
    const greatGrandparents = (detail?.bull.pedigree as { greatGrandparents?: unknown } | null)?.greatGrandparents;
    if (JSON.stringify(treePayload) !== JSON.stringify(pruneTree(detail?.bull.pedigree) ?? {})) {
      patch.pedigreeJson =
        Object.keys(treePayload).length === 0 && !greatGrandparents
          ? null
          : { ...treePayload, ...(greatGrandparents ? { greatGrandparents } : {}) };
    }

    const traitRows = traits.filter((x) => x.code.trim() !== "" || x.value.trim() !== "" || x.label.trim() !== "");
    for (const row of traitRows) {
      if (row.code.trim() === "" || !Number.isFinite(Number(row.value)) || row.value.trim() === "") {
        return { patch, invalid: null, invalidTrait: row.code.trim() || row.label.trim() };
      }
      if (row.reliability.trim() !== "" && !Number.isFinite(Number(row.reliability))) {
        return { patch, invalid: null, invalidTrait: row.code.trim() || row.label.trim() };
      }
    }    const parsedTraits = traitRows.map((x) => ({
      code: x.code.trim(),
      ...(x.label.trim() ? { label: x.label.trim() } : {}),
      value: Number(x.value),
      ...(x.unit.trim() ? { unit: x.unit.trim() } : {}),
      ...(x.reliability.trim() ? { reliability: Number(x.reliability) } : {}),
    }));
    const hasEval =
      parsedTraits.length > 0 || evalMeta.provider.trim() !== "" || evalMeta.referencePopulation.trim() !== "";
    const nextEval = hasEval
      ? {
          ...(evalMeta.provider.trim() ? { provider: evalMeta.provider.trim() } : {}),
          ...(evalMeta.testDate.trim() ? { testDate: evalMeta.testDate.trim() } : {}),
          ...(evalMeta.referencePopulation.trim()
            ? { referencePopulation: evalMeta.referencePopulation.trim() }
            : {}),
          traits: parsedTraits,
        }
      : null;
    if (JSON.stringify(nextEval) !== JSON.stringify(pruneEvaluation(detail?.bull.geneticEvaluation))) {
      patch.geneticEvaluationJson = nextEval;
    }

    return { patch, invalid: null };
  }

  async function save() {
    if (readOnly) return;
    const { patch, invalid, invalidTrait } = buildScalarPatch();
    if (invalid) {
      setError(t("portal.bulls.errNumber", { field: t(bullFieldLabelKey(invalid)) }));
      return;
    }
    if (invalidTrait) {
      setError(t("portal.bulls.errTrait", { trait: invalidTrait }));
      return;
    }
    if (detail && !detail.bull.editable && reason.trim().length < 10) {
      setError(t("portal.bulls.errReason"));
      return;
    }
    setBusy("save");
    setError(null);
    setNotice(null);

    let targetId = bullId ?? null;
    if (!targetId) {
      if (!draft.code.trim()) {
        setBusy(null);
        setError(t("portal.bulls.errCode"));
        return;
      }
      if (source.requiresProvider && !semenProviderId) {
        setBusy(null);
        setError(t("portal.bulls.errProvider"));
        return;
      }
      const created = await source.create({
        ...patch,
        code: draft.code.trim(),
        ...(source.requiresProvider && semenProviderId ? { semenProviderId } : {}),
      });
      if (!created.ok) {
        setBusy(null);
        setError(created.message);
        return;
      }
      targetId = created.data.bullId;
    } else if (Object.keys(patch).length > 0) {
      const body = { ...patch, ...(detail && !detail.bull.editable ? { reason: reason.trim() } : {}) };
      const saved = await source.update(targetId, body);
      if (!saved.ok) {
        setBusy(null);
        setError(saved.message);
        return;
      }
      if ("changeId" in saved.data) {
        setBusy(null);
        setNotice(t("portal.bulls.sentReview"));
        return;
      }
    }

    const dossier = await source.saveDossier(targetId, {
      media,
      progeny,
      events,
    });
    if (!dossier.ok) {
      setBusy(null);
      setError(dossier.message);
      return;
    }
    const refreshed = await source.load(targetId);
    setBusy(null);
    if (refreshed.ok) hydrate(refreshed.data);
    setNotice(t("portal.bulls.saved"));
    if (!bullId) router.replace(source.editHref(targetId));
  }

  async function submitForVerification() {
    if (!bullId) {
      setError(t("portal.bulls.errSaveFirst"));
      return;
    }
    setBusy("submit");
    setError(null);
    setNotice(null);
    const r = await source.submit(bullId);
    if (!r.ok) {
      setBusy(null);
      setError(r.message);
      return;
    }
    const refreshed = await source.load(bullId);
    setBusy(null);
    if (refreshed.ok) hydrate(refreshed.data);
    setNotice(t("portal.bulls.submitted"));
  }

  const title = detail ? `${detail.bull.code} Â· ${detail.bull.name ?? detail.bull.nameBn ?? "â€”"}` : t("portal.bulls.newTitle");
  const completion = detail?.bull.completionPercent ?? 0;

  if (loadError) {
    return (
      <section>
        <Alert message={loadError} />
        <Link className="portal-button portal-button-secondary" href={source.backHref}>
          <ArrowLeft size={15} aria-hidden="true" />
          {t("portal.bulls.back")}
        </Link>
      </section>
    );
  }

  if (bullId && detail === null) return <Loading />;

  return (
    <section className="portal-dossier">
      <header className="portal-dossier-head">
        <div className="portal-dossier-head-main">
          <Link className="portal-link portal-dossier-back" href={source.backHref}>
            <ArrowLeft size={14} aria-hidden="true" />
            {t("portal.bulls.back")}
          </Link>
          <h1 className="portal-page-title">{title}</h1>
          <div className="portal-dossier-badges">
            {detail ? <StatusPill status={detail.bull.status} /> : <span className="portal-pill portal-pill-neutral">{t("portal.bulls.unsaved")}</span>}
            {detail?.publication?.isApproved ? (
              <span className="portal-pill portal-pill-ok">{t("portal.bulls.published")}</span>
            ) : null}
            {!editable ? <span className="portal-pill portal-pill-warn">{t("portal.bulls.needsReview")}</span> : null}
          </div>
        </div>

        <div className="portal-dossier-head-side">
          <div className="portal-meter" aria-label={t("portal.bulls.completion")}>
            <div className="portal-meter-bar">
              <span style={{ width: `${completion}%` }} />
            </div>
            <span className="portal-meter-label">{t("portal.bulls.completionValue", { percent: completion })}</span>
          </div>
          <div className="portal-dossier-actions">
            <button type="button" className="portal-button" disabled={readOnly || busy !== null} onClick={() => void save()}>
              <Save size={15} aria-hidden="true" />
              {busy === "save"
                ? t("portal.common.saving")
                : !editable
                  ? t("portal.bulls.sendReview")
                  : t("portal.common.save")}
            </button>
            {source.canSubmit && detail && (detail.bull.status === "DRAFT" || detail.bull.status === "REJECTED") ? (
              <button
                type="button"
                className="portal-button portal-button-secondary"
                disabled={readOnly || busy !== null}
                onClick={() => void submitForVerification()}
              >
                <Send size={15} aria-hidden="true" />
                {busy === "submit" ? t("portal.common.working") : t("portal.bulls.submit")}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <Alert message={error} />
      {notice ? <Alert message={notice} tone="ok" /> : null}
      {readOnly ? <Alert message={t("portal.bulls.readOnly")} tone="warn" /> : null}
      {!editable && detail?.pendingChangeId ? (
        <Alert message={t("portal.bulls.pendingChange")} tone="info" />
      ) : null}

      {detail && detail.bull.gaps.length > 0 ? (
        <Card title={t("portal.bulls.gapsTitle")} subtitle={t("portal.bulls.gapsBody")}>
          <ul className="portal-gap-list">
            {detail.bull.gaps.map((gap) => (
              <li key={gap.key} className="portal-gap">
                {langIsBn() ? gap.labelBn : gap.labelEn}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <div className="portal-dossier-layout">
        <nav className="portal-dossier-rail" aria-label={t("portal.bulls.sections")}>
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className={cn("portal-rail-link", active === section.id && "is-active")}
            >
              {SECTION_ICON[section.icon]}
              {t(section.titleKey)}
            </a>
          ))}
        </nav>

        <div className="portal-dossier-body">
          <Card
            title={t("portal.bulls.identityCard")}
            subtitle={isAdmin ? t("portal.bulls.identityCardBodyAdmin") : t("portal.bulls.identityCardBody")}
          >
            <div className="portal-grid-2">
              {isAdmin && detail?.provider ? (
                <Field label={t("portal.bulls.f.provider")} hint={t("portal.bulls.hintProviderMove")}>
                  <select
                    className={selectClass}
                    value={reassignTarget?.id ?? detail.provider.id}
                    onChange={(e) => {
                      const next = providerOptions.find((provider) => provider.id === e.target.value);
                      if (next && next.id !== detail.provider?.id) setReassignTarget(next);
                    }}
                  >
                    {(providerOptions.length > 0
                      ? providerOptions
                      : [{ id: detail.provider.id, name: detail.provider.name, nameBn: detail.provider.nameBn, isActive: true }]
                    ).map((provider) => (
                      <option key={provider.id} value={provider.id}>
                        {langIsBn() && provider.nameBn ? provider.nameBn : provider.name}
                        {provider.isActive ? "" : ` (${t("portal.bulls.providerInactive")})`}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : null}

              <Field label={t("portal.bulls.f.code")} hint={t("portal.bulls.hintCode")}>
                <input
                  className={inputClass}
                  value={draft.code ?? ""}
                  disabled={readOnly || Boolean(bullId)}
                  required
                  maxLength={64}
                  placeholder={t("portal.bulls.phCode")}
                  onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value }))}
                />
              </Field>
              <Field label={t("portal.bulls.f.breed")}>
                <select
                  className={selectClass}
                  value={draft.breedId ?? ""}
                  disabled={readOnly}
                  onChange={(e) => setDraft((d) => ({ ...d, breedId: e.target.value }))}
                >
                  <option value="">{t("portal.bulls.optUnset")}</option>
                  {breeds.map((breed) => (
                    <option key={breed.id} value={breed.id}>
                      {langIsBn() ? breed.nameBn : breed.nameEn}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          {sections.map((section) => (
            <div key={section.id} id={section.id} className="portal-dossier-section">
              <Card title={t(section.titleKey)} subtitle={t(section.blurbKey)}>
                {section.fields.length > 0 ? (
                  <div className="portal-grid-2">
                    {section.fields.map((spec) => (
                      <Field
                        key={spec.key}
                        label={t(spec.labelKey)}
                        {...(spec.hintKey ? { hint: t(spec.hintKey) } : {})}
                      >
                        <SpecInput
                          spec={spec}
                          value={draft[spec.key] ?? ""}
                          disabled={readOnly}
                          onChange={(value) => setDraft((d) => ({ ...d, [spec.key]: value }))}
                        />
                      </Field>
                    ))}
                  </div>
                ) : null}

                {section.id === "pedigree" ? (
                  <>
                    <h3 className="portal-subhead">{t("portal.bulls.tree.heading")}</h3>
                    <p className="portal-hint">{t("portal.bulls.tree.hint")}</p>
                    <div className="portal-tree">
                      {PEDIGREE_NODES.map((node) => (
                        <div key={node.key} className="portal-tree-node">
                          <p className="portal-tree-title">{t(node.labelKey)}</p>
                          <div className="portal-grid-2">
                            {NODE_FIELDS.map((f) => (
                              <Field key={f.key} label={t(f.labelKey)}>
                                <input
                                  className={inputClass}
                                  value={tree[node.key]?.[f.key] ?? ""}
                                  disabled={readOnly}
                                  maxLength={160}
                                  onChange={(e) =>
                                    setTree((prev) => ({
                                      ...prev,
                                      [node.key]: { ...(prev[node.key] ?? {}), [f.key]: e.target.value },
                                    }))
                                  }
                                />
                              </Field>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}

                {section.id === "proof" ? (
                  <>
                    <h3 className="portal-subhead">{t("portal.bulls.eval.heading")}</h3>
                    <p className="portal-hint">{t("portal.bulls.eval.hint")}</p>
                    <div className="portal-grid-2">
                      <Field label={t("portal.bulls.eval.provider")}>
                        <input
                          className={inputClass}
                          value={evalMeta.provider}
                          disabled={readOnly}
                          maxLength={120}
                          onChange={(e) => setEvalMeta((m) => ({ ...m, provider: e.target.value }))}
                        />
                      </Field>
                      <Field label={t("portal.bulls.eval.testDate")}>
                        <input
                          className={inputClass}
                          value={evalMeta.testDate}
                          disabled={readOnly}
                          maxLength={32}
                          placeholder="2026-01-31"
                          onChange={(e) => setEvalMeta((m) => ({ ...m, testDate: e.target.value }))}
                        />
                      </Field>
                      <Field label={t("portal.bulls.eval.reference")}>
                        <input
                          className={inputClass}
                          value={evalMeta.referencePopulation}
                          disabled={readOnly}
                          maxLength={160}
                          onChange={(e) => setEvalMeta((m) => ({ ...m, referencePopulation: e.target.value }))}
                        />
                      </Field>
                    </div>
                    <div className="portal-table-scroll mt-3">
                      <table className="portal-table">
                        <thead>
                          <tr>
                            <th scope="col">{t("portal.bulls.eval.colCode")}</th>
                            <th scope="col">{t("portal.bulls.eval.colLabel")}</th>
                            <th scope="col">{t("portal.bulls.eval.colValue")}</th>
                            <th scope="col">{t("portal.bulls.eval.colUnit")}</th>
                            <th scope="col">{t("portal.bulls.eval.colReliability")}</th>
                            <th scope="col" />
                          </tr>
                        </thead>
                        <tbody>
                          {traits.map((trait, index) => (
                            <tr key={index}>
                              {(["code", "label", "value", "unit", "reliability"] as const).map((field) => (
                                <td key={field}>
                                  <input
                                    className={inputClass}
                                    value={trait[field]}
                                    disabled={readOnly}
                                    inputMode={field === "value" || field === "reliability" ? "decimal" : undefined}
                                    onChange={(e) =>
                                      setTraits((prev) =>
                                        prev.map((row, i) => (i === index ? { ...row, [field]: e.target.value } : row)),
                                      )
                                    }
                                  />
                                </td>
                              ))}
                              <td className="portal-cell-actions">
                                <button
                                  type="button"
                                  className="portal-icon-button portal-icon-danger"
                                  disabled={readOnly}
                                  onClick={() => setTraits((prev) => prev.filter((_, i) => i !== index))}
                                >
                                  Ã—
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button
                      type="button"
                      className="portal-button portal-button-secondary portal-button-sm mt-3"
                      disabled={readOnly}
                      onClick={() => setTraits((prev) => [...prev, emptyTrait()])}
                    >
                      {t("portal.bulls.eval.addTrait")}
                    </button>
                  </>
                ) : null}

                {section.id === "progeny" ? (
                  <ProgenyEditor rows={progeny} onChange={setProgeny} readOnly={readOnly} />
                ) : null}

                {section.id === "history" ? (
                  <HistoryEditor
                    rows={events}
                    documentIds={media.filter((m) => m.kind === "DOCUMENT").map((m) => m.uploadedFileId)}
                    onChange={setEvents}
                    readOnly={readOnly}
                  />
                ) : null}

                {section.id === "media" ? (
                  <BullMediaManager
                    media={media}
                    onChange={setMedia}
                    readOnly={readOnly}
                    upload={source.upload}
                    mediaUrl={source.mediaUrl}
                  />
                ) : null}
              </Card>
            </div>
          ))}

          {!editable ? (
            <Card title={t("portal.bulls.reasonTitle")} subtitle={t("portal.bulls.reasonBody")}>
              <Field label={t("portal.bulls.f.reason")}>
                <textarea
                  className={inputClass}
                  rows={3}
                  minLength={10}
                  maxLength={500}
                  value={reason}
                  disabled={readOnly}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t("portal.bulls.reasonPh")}
                />
              </Field>
            </Card>
          ) : null}

          {detail ? (
            <Card
              title={t("portal.bulls.stockTitle")}
              subtitle={isAdmin ? t("portal.bulls.stockBodyAdmin") : t("portal.bulls.stockBody")}
            >
              <div className="portal-grid-3">
                <div>
                  <p className="portal-stat-label">{t("portal.bulls.statBatches")}</p>
                  <p className="portal-stat-value">{detail.bull.batchCount}</p>
                </div>
                <div>
                  <p className="portal-stat-label">{t("portal.bulls.statProduced")}</p>
                  <p className="portal-stat-value">{detail.bull.producedTotal}</p>
                </div>
                <div>
                  <p className="portal-stat-label">{t("portal.bulls.statStock")}</p>
                  <p className="portal-stat-value">{detail.bull.centralBalance}</p>
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      {isAdmin && reassignTarget && detail?.provider ? (
        <ReassignProviderModal
          bullCode={String(detail.bull.code ?? "")}
          from={detail.provider}
          to={reassignTarget}
          onCancel={() => setReassignTarget(null)}
          onConfirm={submitReassign}
        />
      ) : null}
    </section>
  );
}

function SpecInput({
  spec,
  value,
  disabled,
  onChange,
}: Readonly<{ spec: BullFieldSpec; value: string; disabled: boolean; onChange: (value: string) => void }>) {
  const { t } = useAdminI18n();
  if (spec.kind === "select") {
    return (
      <select className={selectClass} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {(spec.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </select>
    );
  }
  if (spec.kind === "textarea") {
    return (
      <textarea
        className={inputClass}
        rows={4}
        value={value}
        disabled={disabled}
        maxLength={spec.max}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <input
      className={inputClass}
      type={spec.kind === "number" ? "number" : spec.kind === "date" ? "date" : "text"}
      {...(spec.kind === "number" ? { step: spec.step ?? "any", inputMode: "decimal" as const } : {})}
      {...(spec.max ? { maxLength: spec.max } : {})}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function ProgenyEditor({
  rows,
  onChange,
  readOnly,
}: Readonly<{ rows: BullProgenyRow[]; onChange: (next: BullProgenyRow[]) => void; readOnly: boolean }>) {
  const { t } = useAdminI18n();
  const patch = (index: number, next: Partial<BullProgenyRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...next } : row)));

  const textCols: { key: keyof BullProgenyRow; labelKey: AdminMessageKey }[] = [
    { key: "code", labelKey: "portal.bulls.prog.colCode" },
    { key: "name", labelKey: "portal.bulls.prog.colName" },
    { key: "damTag", labelKey: "portal.bulls.prog.colDam" },
    { key: "ownerName", labelKey: "portal.bulls.prog.colOwner" },
    { key: "upazila", labelKey: "portal.bulls.prog.colUpazila" },
    { key: "district", labelKey: "portal.bulls.prog.colDistrict" },
    { key: "classification", labelKey: "portal.bulls.prog.colClass" },
  ];
  const numCols: { key: keyof BullProgenyRow; labelKey: AdminMessageKey }[] = [
    { key: "dailyMilkLitres", labelKey: "portal.bulls.prog.colDaily" },
    { key: "lactationLitres", labelKey: "portal.bulls.prog.colLactation" },
  ];

  return (
    <div>
      <p className="portal-hint">{t("portal.bulls.prog.hint")}</p>
      {rows.length === 0 ? <p className="portal-note">{t("portal.bulls.prog.empty")}</p> : null}
      {rows.length > 0 ? (
        <div className="portal-table-scroll">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">{t("portal.bulls.prog.colSex")}</th>
                <th scope="col">{t("portal.bulls.prog.colBirth")}</th>
                {textCols.map((c) => (
                  <th key={String(c.key)} scope="col">
                    {t(c.labelKey)}
                  </th>
                ))}
                {numCols.map((c) => (
                  <th key={String(c.key)} scope="col">
                    {t(c.labelKey)}
                  </th>
                ))}
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id ?? index}>
                  <td>
                    <select
                      className={selectClass}
                      value={row.sex}
                      disabled={readOnly}
                      onChange={(e) => patch(index, { sex: e.target.value as BullProgenyRow["sex"] })}
                    >
                      <option value="FEMALE">{t("portal.bulls.sexF")}</option>
                      <option value="MALE">{t("portal.bulls.sexM")}</option>
                      <option value="UNKNOWN">{t("portal.bulls.sexU")}</option>
                    </select>
                  </td>
                  <td>
                    <input
                      className={inputClass}
                      type="date"
                      value={row.birthDate ? row.birthDate.slice(0, 10) : ""}
                      disabled={readOnly}
                      onChange={(e) =>
                        patch(index, {
                          birthDate: e.target.value ? new Date(`${e.target.value}T00:00:00.000Z`).toISOString() : null,
                        })
                      }
                    />
                  </td>
                  {textCols.map((c) => (
                    <td key={String(c.key)}>
                      <input
                        className={inputClass}
                        value={(row[c.key] as string | null) ?? ""}
                        disabled={readOnly}
                        maxLength={160}
                        onChange={(e) => patch(index, { [c.key]: e.target.value || null })}
                      />
                    </td>
                  ))}
                  {numCols.map((c) => (
                    <td key={String(c.key)}>
                      <input
                        className={inputClass}
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        value={row[c.key] === null || row[c.key] === undefined ? "" : String(row[c.key])}
                        disabled={readOnly}
                        onChange={(e) =>
                          patch(index, {
                            [c.key]: e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                    </td>
                  ))}
                  <td className="portal-cell-actions">
                    <button
                      type="button"
                      className="portal-icon-button portal-icon-danger"
                      disabled={readOnly}
                      onClick={() => onChange(rows.filter((_, i) => i !== index))}
                    >
                      Ã—
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <button
        type="button"
        className="portal-button portal-button-secondary portal-button-sm mt-3"
        disabled={readOnly}
        onClick={() =>
          onChange([
            ...rows,
            {
              sex: "FEMALE",
              code: null,
              name: null,
              birthDate: null,
              damTag: null,
              ownerName: null,
              upazila: null,
              district: null,
              dailyMilkLitres: null,
              lactationLitres: null,
              classification: null,
              notes: null,
              sortOrder: rows.length,
            },
          ])
        }
      >
        {t("portal.bulls.prog.add")}
      </button>
    </div>
  );
}

const EVENT_KINDS = [
  "CALVING",
  "BREEDING",
  "HEALTH_TEST",
  "VACCINATION",
  "EVALUATION",
  "SHOW",
  "AWARD",
  "RELOCATION",
  "NOTE",
] as const;

const EVENT_KIND_KEYS: Record<(typeof EVENT_KINDS)[number], AdminMessageKey> = {
  CALVING: "portal.bulls.hist.kindCALVING",
  BREEDING: "portal.bulls.hist.kindBREEDING",
  HEALTH_TEST: "portal.bulls.hist.kindHEALTH_TEST",
  VACCINATION: "portal.bulls.hist.kindVACCINATION",
  EVALUATION: "portal.bulls.hist.kindEVALUATION",
  SHOW: "portal.bulls.hist.kindSHOW",
  AWARD: "portal.bulls.hist.kindAWARD",
  RELOCATION: "portal.bulls.hist.kindRELOCATION",
  NOTE: "portal.bulls.hist.kindNOTE",
};

function HistoryEditor({
  rows,
  documentIds,
  onChange,
  readOnly,
}: Readonly<{
  rows: BullEventRow[];
  documentIds: string[];
  onChange: (next: BullEventRow[]) => void;
  readOnly: boolean;
}>) {
  const { t } = useAdminI18n();
  const patch = (index: number, next: Partial<BullEventRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...next } : row)));

  return (
    <div>
      <p className="portal-hint">{t("portal.bulls.hist.hint")}</p>
      {rows.length === 0 ? <p className="portal-note">{t("portal.bulls.hist.empty")}</p> : null}
      <ol className="portal-timeline">
        {rows.map((row, index) => (
          <li key={row.id ?? index} className="portal-timeline-item">
            <div className="portal-grid-2">
              <Field label={t("portal.bulls.hist.kind")}>
                <select
                  className={selectClass}
                  value={row.kind}
                  disabled={readOnly}
                  onChange={(e) => patch(index, { kind: e.target.value as BullEventRow["kind"] })}
                >
                  {EVENT_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {t(EVENT_KIND_KEYS[kind])}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("portal.bulls.hist.date")}>
                <input
                  className={inputClass}
                  type="date"
                  value={row.occurredOn.slice(0, 10)}
                  disabled={readOnly}
                  onChange={(e) =>
                    patch(index, {
                      occurredOn: new Date(`${e.target.value}T00:00:00.000Z`).toISOString(),
                    })
                  }
                />
              </Field>
              <Field label={t("portal.bulls.hist.titleBn")}>
                <input
                  className={inputClass}
                  value={row.titleBn}
                  disabled={readOnly}
                  maxLength={200}
                  onChange={(e) => patch(index, { titleBn: e.target.value })}
                />
              </Field>
              <Field label={t("portal.bulls.hist.titleEn")}>
                <input
                  className={inputClass}
                  value={row.titleEn ?? ""}
                  disabled={readOnly}
                  maxLength={200}
                  onChange={(e) => patch(index, { titleEn: e.target.value || null })}
                />
              </Field>
              <Field label={t("portal.bulls.hist.detailBn")}>
                <textarea
                  className={inputClass}
                  rows={2}
                  value={row.detailBn ?? ""}
                  disabled={readOnly}
                  maxLength={1000}
                  onChange={(e) => patch(index, { detailBn: e.target.value || null })}
                />
              </Field>
              <Field label={t("portal.bulls.hist.detailEn")}>
                <textarea
                  className={inputClass}
                  rows={2}
                  value={row.detailEn ?? ""}
                  disabled={readOnly}
                  maxLength={1000}
                  onChange={(e) => patch(index, { detailEn: e.target.value || null })}
                />
              </Field>
              <Field label={t("portal.bulls.hist.document")} hint={t("portal.bulls.hist.documentHint")}>
                <select
                  className={selectClass}
                  value={row.fileId ?? ""}
                  disabled={readOnly}
                  onChange={(e) => patch(index, { fileId: e.target.value || null })}
                >
                  <option value="">{t("portal.bulls.hist.noDocument")}</option>
                  {documentIds.map((id) => (
                    <option key={id} value={id}>
                      {id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button
              type="button"
              className="portal-link portal-link-danger"
              disabled={readOnly}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              {t("portal.common.remove")}
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="portal-button portal-button-secondary portal-button-sm mt-3"
        disabled={readOnly}
        onClick={() =>
          onChange([
            ...rows,
            {
              kind: "CALVING",
              occurredOn: new Date().toISOString(),
              titleBn: "",
              titleEn: null,
              detailBn: null,
              detailEn: null,
              fileId: null,
            },
          ])
        }
      >
        {t("portal.bulls.hist.add")}
      </button>
    </div>
  );
}

/** The active dictionary decides which of the two labels a gap is shown in. */
function langIsBn(): boolean {
  if (typeof document === "undefined") return true;
  return document.documentElement.lang !== "en";
}

/** Strips everything but the six named nodes so a comparison is about the tree, not about JSON key order. */
function pruneTree(pedigree: unknown): Record<string, Record<string, string>> {
  const source = (pedigree ?? {}) as Record<string, unknown>;
  const out: Record<string, Record<string, string>> = {};
  for (const node of PEDIGREE_NODES) {
    const value = (source[node.key] ?? null) as Record<string, unknown> | null;
    if (!value) continue;
    const filled = Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
        .map(([k, v]) => [k, String(v)]),
    );
    if (Object.keys(filled).length > 0) out[node.key] = filled;
  }
  return out;
}

/**
 * The stored evaluation, normalised to the shape the editor writes back â€” same keys in the same order, so the
 * comparison in `buildScalarPatch` is about the figures and not about how Prisma happened to serialise them.
 */
function pruneEvaluation(value: unknown): Record<string, unknown> | null {
  const source = (value ?? null) as {
    provider?: unknown;
    testDate?: unknown;
    referencePopulation?: unknown;
    traits?: unknown;
  } | null;
  if (!source) return null;

  const traits = Array.isArray(source.traits)
    ? source.traits.map((raw) => {
        const trait = (raw ?? {}) as Record<string, unknown>;
        const code = trait.code === undefined || trait.code === null ? "" : String(trait.code);
        const value = Number(trait.value);
        return {
          code,
          ...(trait.label ? { label: String(trait.label) } : {}),
          value: Number.isFinite(value) ? value : 0,
          ...(trait.unit ? { unit: String(trait.unit) } : {}),
          ...(trait.reliability !== undefined && trait.reliability !== null
            ? { reliability: Number(trait.reliability) }
            : {}),
        };
      })
    : [];

  const normalised = {
    ...(source.provider ? { provider: String(source.provider) } : {}),
    ...(source.testDate ? { testDate: String(source.testDate) } : {}),
    ...(source.referencePopulation ? { referencePopulation: String(source.referencePopulation) } : {}),
    traits,
  };
  const empty =
    normalised.provider === undefined &&
    normalised.testDate === undefined &&
    normalised.referencePopulation === undefined &&
    traits.length === 0;
  return empty ? null : normalised;
}
