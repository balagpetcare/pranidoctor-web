'use client';

import { format, parseISO } from 'date-fns';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { AdminBadge } from '@/components/admin-ui/AdminBadge';
import { AdminErrorState } from '@/components/admin-ui/AdminErrorState';
import { AdminFormSection } from '@/components/admin-ui/AdminFormSection';
import { AdminLoadingState } from '@/components/admin-ui/AdminLoadingState';
import { AdminTable } from '@/components/admin-ui/AdminTable';
import { serviceRequestTypeBn } from '@/components/admin/service-requests/service-request-labels';
import { adminFetch } from '@/lib/admin/admin-fetch';
import { readAdminJson } from '@/lib/admin/read-admin-json';
import type { AdminPrescriptionDetailDto } from '@/lib/admin-prescriptions/types';

import {
  prescriptionStatusBadgeVariant,
  prescriptionStatusBn,
} from './prescription-labels';

function fmtIso(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'yyyy-MM-dd HH:mm');
  } catch {
    return iso;
  }
}

export function PrescriptionDetailPanel({ prescriptionId }: { prescriptionId: string }) {
  const [detail, setDetail] = useState<AdminPrescriptionDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await readAdminJson<{ prescription: AdminPrescriptionDetailDto }>(
        await adminFetch(`/api/admin/prescriptions/${prescriptionId}`),
      );
      setDetail(data.prescription);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load prescription');
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [prescriptionId]);

  useEffect(() => {
    void load();
  }, [load, retryKey]);

  if (loading) {
    return <AdminLoadingState message="প্রেসক্রিপশন লোড হচ্ছে…" />;
  }

  if (error && !detail) {
    return (
      <AdminErrorState message={error} onRetry={() => setRetryKey((k) => k + 1)} />
    );
  }

  if (!detail) return null;

  const rx = detail.prescription;
  const provider = detail.doctor ?? detail.aiTechnician;

  return (
    <div className="space-y-8" lang="bn">
      <AdminFormSection
        title="প্রেসক্রিপশন"
        description={`আইডি: ${rx.id}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <AdminBadge variant={prescriptionStatusBadgeVariant(rx.status)}>
            {prescriptionStatusBn(rx.status)}
          </AdminBadge>
        </div>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              তৈরি
            </dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">
              {fmtIso(rx.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              বৈধ পর্যন্ত
            </dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">
              {fmtIso(rx.validUntil)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              নির্দেশনা
            </dt>
            <dd className="mt-0.5 whitespace-pre-wrap text-zinc-900 dark:text-zinc-100">
              {rx.instructions?.trim() || '—'}
            </dd>
          </div>
        </dl>
      </AdminFormSection>

      <AdminFormSection title="ওষুধসমূহ" description="প্রেসক্রিপশন আইটেম।">
        {detail.items.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">কোনো আইটেম নেই।</p>
        ) : (
          <AdminTable>
            <thead>
              <tr className="border-b bg-zinc-50 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
                <th className="px-4 py-2">ওষুধ</th>
                <th className="px-4 py-2">ডোজ</th>
                <th className="px-4 py-2">সময়কাল</th>
                <th className="px-4 py-2">পরিমাণ</th>
                <th className="px-4 py-2">নির্দেশ</th>
              </tr>
            </thead>
            <tbody>
              {detail.items.map((item) => (
                <tr key={item.id} className="border-b align-top text-sm">
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                    {item.medicineName}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {item.dosage?.trim() || '—'}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {item.duration?.trim() || '—'}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {item.quantity?.trim() || '—'}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {item.instruction?.trim() || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminFormSection>

      <AdminFormSection title="রোগী (গ্রাহক)" description="প্রেসক্রিপশন গ্রহীতা।">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">নাম</dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">
              {detail.patient.displayName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">ফোন</dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">
              {detail.patient.phone?.trim() || '—'}
            </dd>
          </div>
        </dl>
      </AdminFormSection>

      <AdminFormSection title="পশু" description="চিকিৎসার বিষয়।">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">নাম</dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{detail.animal.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              প্রজাতি
            </dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{detail.animal.species}</dd>
          </div>
        </dl>
      </AdminFormSection>

      <AdminFormSection title="প্রদানকারী" description="ডাক্তার বা এআই টেকনিশিয়ান।">
        <p className="text-sm text-zinc-900 dark:text-zinc-100">
          {provider?.displayName ?? '—'}
        </p>
      </AdminFormSection>

      <AdminFormSection
        title="সেবা অনুরোধ"
        description="সংশ্লিষ্ট বুকিং / কেস।"
      >
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              ধরন
            </dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">
              {serviceRequestTypeBn(detail.serviceRequest.serviceType)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              স্ট্যাটাস
            </dt>
            <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">
              {detail.serviceRequest.status}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              সমস্যা / লক্ষণ
            </dt>
            <dd className="mt-0.5 whitespace-pre-wrap text-zinc-900 dark:text-zinc-100">
              {detail.serviceRequest.problemOrSymptom?.trim() || '—'}
            </dd>
          </div>
        </dl>
        <p className="mt-4">
          <Link
            href={`/admin/service-requests/${detail.serviceRequest.id}`}
            className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            সেবা অনুরোধ বিস্তারিত →
          </Link>
        </p>
      </AdminFormSection>

      {detail.treatmentCases.length > 0 ? (
        <AdminFormSection title="চিকিৎসা কেস" description="সংশ্লিষ্ট ট্রিটমেন্ট কেস।">
          <ul className="space-y-3">
            {detail.treatmentCases.map((tc) => (
              <li
                key={tc.id}
                className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-zinc-500">{tc.id}</span>
                  <AdminBadge variant="neutral">{tc.status}</AdminBadge>
                </div>
                {tc.diagnosis?.trim() ? (
                  <p className="mt-2 text-sm text-zinc-800 dark:text-zinc-200">
                    <span className="font-medium">নির্ণয়:</span> {tc.diagnosis}
                  </p>
                ) : null}
                {tc.chiefComplaint?.trim() ? (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {tc.chiefComplaint}
                  </p>
                ) : null}
                <p className="mt-2 text-xs text-zinc-500">
                  রেকর্ড: {fmtIso(tc.recordedAt)}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            <Link
              href="/admin/service-requests"
              className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              কেস তালিকা →
            </Link>
          </p>
        </AdminFormSection>
      ) : null}
    </div>
  );
}
