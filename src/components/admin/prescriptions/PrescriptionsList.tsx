'use client';

import { format, parseISO } from 'date-fns';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AdminActionButton } from '@/components/admin-ui/AdminActionButton';
import { AdminBadge } from '@/components/admin-ui/AdminBadge';
import { AdminEmptyState } from '@/components/admin-ui/AdminEmptyState';
import { AdminErrorState } from '@/components/admin-ui/AdminErrorState';
import { AdminFormSection } from '@/components/admin-ui/AdminFormSection';
import { AdminLoadingState } from '@/components/admin-ui/AdminLoadingState';
import { AdminTable } from '@/components/admin-ui/AdminTable';
import { adminFetch } from '@/lib/admin/admin-fetch';
import type {
  AdminPrescriptionListItemDto,
  AdminPrescriptionListResponse,
} from '@/lib/admin-prescriptions/types';
import { readAdminJson } from '@/lib/admin/read-admin-json';
import { cn } from '@/lib/cn';

import {
  prescriptionStatusBadgeVariant,
  prescriptionStatusBn,
} from './prescription-labels';

const PAGE_SIZE = 25;

const STATUS_OPTIONS = [
  { value: '', label: 'সব স্ট্যাটাস' },
  { value: 'ACTIVE', label: 'সক্রিয়' },
  { value: 'VOIDED', label: 'বাতিল' },
];

const SORT_OPTIONS = [
  { value: 'createdAt_desc', label: 'নতুন প্রথম' },
  { value: 'createdAt_asc', label: 'পুরনো প্রথম' },
  { value: 'validUntil_desc', label: 'বৈধতা (শেষ)' },
  { value: 'validUntil_asc', label: 'বৈধতা (আগে)' },
  { value: 'updatedAt_desc', label: 'সম্পাদিত (সাম্প্রতিক)' },
];

function inputClassName(): string {
  return cn(
    'mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm',
    'outline-none ring-emerald-600 focus:border-emerald-600 focus:ring-2',
    'dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100',
  );
}

function fmtIso(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'yyyy-MM-dd HH:mm');
  } catch {
    return iso;
  }
}

function medicinePreview(items: AdminPrescriptionListItemDto['items']): string {
  if (!items.length) return '—';
  const names = items.map((i) => i.medicineName).filter(Boolean);
  if (names.length <= 2) return names.join(', ');
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
}

export type PrescriptionsListProps = Readonly<{
  /** Pre-filter e.g. from service request detail link */
  initialServiceRequestId?: string;
  initialDoctorId?: string;
  initialAnimalId?: string;
  initialCustomerId?: string;
  compact?: boolean;
}>;

export function PrescriptionsList({
  initialServiceRequestId,
  initialDoctorId,
  initialAnimalId,
  initialCustomerId,
  compact = false,
}: PrescriptionsListProps) {
  const [rows, setRows] = useState<AdminPrescriptionListItemDto[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [draftSearch, setDraftSearch] = useState('');
  const [draftStatus, setDraftStatus] = useState('');
  const [draftSort, setDraftSort] = useState('createdAt_desc');
  const [draftDateFrom, setDraftDateFrom] = useState('');
  const [draftDateTo, setDraftDateTo] = useState('');
  const [draftServiceRequestId, setDraftServiceRequestId] = useState(
    initialServiceRequestId ?? '',
  );

  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedSort, setAppliedSort] = useState('createdAt_desc');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');
  const [appliedServiceRequestId, setAppliedServiceRequestId] = useState(
    initialServiceRequestId ?? '',
  );

  useEffect(() => {
    if (!initialServiceRequestId?.trim()) return;
    setDraftServiceRequestId(initialServiceRequestId);
    setAppliedServiceRequestId(initialServiceRequestId);
    setOffset(0);
  }, [initialServiceRequestId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams();
      p.set('limit', String(PAGE_SIZE));
      p.set('offset', String(offset));
      if (appliedSearch.trim()) p.set('search', appliedSearch.trim());
      if (appliedStatus) p.set('status', appliedStatus);
      if (appliedSort) p.set('sort', appliedSort);
      if (appliedDateFrom) p.set('dateFrom', new Date(appliedDateFrom).toISOString());
      if (appliedDateTo) p.set('dateTo', new Date(appliedDateTo).toISOString());
      if (appliedServiceRequestId.trim()) {
        p.set('serviceRequestId', appliedServiceRequestId.trim());
      }
      if (initialDoctorId) p.set('doctorId', initialDoctorId);
      if (initialAnimalId) p.set('animalId', initialAnimalId);
      if (initialCustomerId) p.set('customerId', initialCustomerId);

      const data = await readAdminJson<AdminPrescriptionListResponse>(
        await adminFetch(`/api/admin/prescriptions?${p.toString()}`),
      );
      setRows(data.prescriptions);
      setTotal(data.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load prescriptions');
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    offset,
    appliedSearch,
    appliedStatus,
    appliedSort,
    appliedDateFrom,
    appliedDateTo,
    appliedServiceRequestId,
    initialDoctorId,
    initialAnimalId,
    initialCustomerId,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const applyFilters = () => {
    setAppliedSearch(draftSearch);
    setAppliedStatus(draftStatus);
    setAppliedSort(draftSort);
    setAppliedDateFrom(draftDateFrom);
    setAppliedDateTo(draftDateTo);
    setAppliedServiceRequestId(draftServiceRequestId);
    setOffset(0);
  };

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (appliedServiceRequestId) parts.push(`SR: ${appliedServiceRequestId.slice(0, 8)}…`);
    if (appliedStatus) parts.push(prescriptionStatusBn(appliedStatus));
    if (appliedSearch) parts.push(`"${appliedSearch}"`);
    return parts.length ? parts.join(' · ') : 'সব প্রেসক্রিপশন';
  }, [appliedServiceRequestId, appliedStatus, appliedSearch]);

  return (
    <div className="space-y-6">
      {!compact ? (
        <AdminFormSection
          title="ফিল্টার"
          description={filterSummary}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm sm:col-span-2 lg:col-span-3">
              অনুসন্ধান
              <input
                className={inputClassName()}
                placeholder="ওষুধ, গ্রাহক, ডাক্তার, পশু, আইডি…"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
              />
            </label>
            <label className="text-sm">
              স্ট্যাটাস
              <select
                className={inputClassName()}
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value || 'all'} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              সাজান
              <select
                className={inputClassName()}
                value={draftSort}
                onChange={(e) => setDraftSort(e.target.value)}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              সেবা অনুরোধ আইডি
              <input
                className={inputClassName()}
                value={draftServiceRequestId}
                onChange={(e) => setDraftServiceRequestId(e.target.value)}
                placeholder="ঐচ্ছিক"
              />
            </label>
            <label className="text-sm">
              তারিখ থেকে
              <input
                type="date"
                className={inputClassName()}
                value={draftDateFrom}
                onChange={(e) => setDraftDateFrom(e.target.value)}
              />
            </label>
            <label className="text-sm">
              তারিখ পর্যন্ত
              <input
                type="date"
                className={inputClassName()}
                value={draftDateTo}
                onChange={(e) => setDraftDateTo(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <AdminActionButton type="button" onClick={applyFilters}>
              প্রয়োগ
            </AdminActionButton>
            <AdminActionButton
              type="button"
              variant="secondary"
              onClick={() => void load()}
            >
              রিফ্রেশ
            </AdminActionButton>
          </div>
        </AdminFormSection>
      ) : null}

      {loading ? <AdminLoadingState message="প্রেসক্রিপশন লোড হচ্ছে…" /> : null}
      {error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : null}

      {!loading && !error && rows.length === 0 ? (
        <AdminEmptyState
          title="কোনো প্রেসক্রিপশন নেই"
          description="ফিল্টার বা অনুসন্ধান পরিবর্তন করে আবার চেষ্টা করুন।"
        />
      ) : null}

      {!loading && !error && rows.length > 0 ? (
        <>
          <AdminTable>
            <thead>
              <tr className="border-b bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                <th className="px-4 py-2">তারিখ</th>
                <th className="px-4 py-2">গ্রাহক / পশু</th>
                <th className="px-4 py-2">ডাক্তার</th>
                <th className="px-4 py-2">ওষুধ</th>
                <th className="px-4 py-2">স্ট্যাটাস</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b align-top">
                  <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                    {fmtIso(r.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">
                      {r.customer.displayName}
                    </div>
                    <div className="text-zinc-600 dark:text-zinc-400">
                      {r.animal.name} · {r.animal.species}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                    {r.doctor?.displayName ?? r.aiTechnician?.displayName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300">
                    {medicinePreview(r.items)}
                  </td>
                  <td className="px-4 py-3">
                    <AdminBadge variant={prescriptionStatusBadgeVariant(r.status)}>
                      {prescriptionStatusBn(r.status)}
                    </AdminBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/prescriptions/${r.id}`}
                      className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      বিস্তারিত
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600 dark:text-zinc-400">
            <span>
              মোট {total} · পৃষ্ঠা {page}/{totalPages}
            </span>
            <div className="flex gap-2">
              <AdminActionButton
                type="button"
                variant="secondary"
                disabled={offset === 0}
                onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
              >
                আগে
              </AdminActionButton>
              <AdminActionButton
                type="button"
                variant="secondary"
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => setOffset((o) => o + PAGE_SIZE)}
              >
                পরে
              </AdminActionButton>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
