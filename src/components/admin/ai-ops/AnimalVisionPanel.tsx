'use client';


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useEffect, useState } from 'react';
import { AdminPageHeader } from '@/components/admin-ui/AdminPageHeader';
import { AiOpsResourceBoundary } from './AiOpsResourceBoundary';
import { aiAdminPut, useAiAdminResource } from './use-ai-admin-resource';

type VisionOption = {
  providerKey: string;
  displayName: string;
  configured: boolean;
  defaultVisionModel: string | null;
};

type VisionConfig = {
  enabled: boolean;
  providerKey: string;
  modelKey: string | null;
  minConfidence: number;
};

type VisionOptionsResponse = {
  settingsKey: string;
  options: VisionOption[];
  current: VisionConfig | null;
};

/** Pick which AI vision provider/model estimates an animal's weight from its photos. */
export function AnimalVisionPanel() {
  const { data, error, loading, reload } = useAiAdminResource<VisionOptionsResponse>(
    '/api/admin/ai-ops/animal-vision/options',
  );
  const [enabled, setEnabled] = useState(false);
  const [providerKey, setProviderKey] = useState('');
  const [modelKey, setModelKey] = useState('');
  const [minConfidence, setMinConfidence] = useState('0.4');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setEnabled(Boolean(data.current?.enabled));
    setProviderKey(data.current?.providerKey ?? '');
    setModelKey(data.current?.modelKey ?? '');
    setMinConfidence(String(data.current?.minConfidence ?? 0.4));
  }, [data]);

  const selected = data?.options.find((o) => o.providerKey === providerKey);

  async function save() {
    if (!data) return;
    setSaving(true);
    setMessage(null);
    try {
      const min = Number(minConfidence);
      await aiAdminPut(`/api/admin/ai-ops/settings/${data.settingsKey}`, {
        settingsJson: {
          enabled,
          providerKey,
          ...(modelKey.trim() ? { modelKey: modelKey.trim() } : {}),
          minConfidence: Number.isFinite(min) ? Math.min(Math.max(min, 0), 1) : 0.4,
        },
      });
      setMessage('সংরক্ষিত হয়েছে');
      await reload();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'সংরক্ষণ করা যায়নি');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="প্রাণীর ওজন — ভিশন এআই"
        description="প্রাণীর ছবি দেখে ওজন অনুমানের জন্য কোন এআই প্রোভাইডার ও মডেল ব্যবহার হবে তা এখানে বাছুন। মাপ বা জানা ওজন থাকলে সেটাই আগে ব্যবহার হয়।"
      />
      <AiOpsResourceBoundary loading={loading} error={error} reload={reload}>
        <div className="max-w-xl space-y-4 rounded-lg border p-4">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            <span>ছবি থেকে ওজন অনুমান চালু</span>
          </label>

          <label className="block space-y-1">
            <span className="text-sm">প্রোভাইডার (শুধু ছবি পড়তে সক্ষমগুলো)</span>
            <select
              className="w-full rounded border p-2"
              value={providerKey}
              onChange={(e) => setProviderKey(e.target.value)}
            >
              <option value="">— বাছুন —</option>
              {data?.options.map((o) => (
                <option key={o.providerKey} value={o.providerKey}>
                  {o.displayName}
                  {o.configured ? '' : ' (API কী নেই)'}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-sm">
              মডেল (ঐচ্ছিক){selected?.defaultVisionModel ? ` — ফাঁকা রাখলে: ${selected.defaultVisionModel}` : ''}
            </span>
            <input
              className="w-full rounded border p-2"
              value={modelKey}
              onChange={(e) => setModelKey(e.target.value)}
              placeholder={selected?.defaultVisionModel ?? ''}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-sm">সর্বনিম্ন নির্ভরযোগ্যতা (০–১); এর নিচের অনুমান মালিককে দেখানো হয় না</span>
            <input
              className="w-full rounded border p-2"
              value={minConfidence}
              onChange={(e) => setMinConfidence(e.target.value)}
              inputMode="decimal"
            />
          </label>

          {enabled && selected && !selected.configured && (
            <p className="text-sm text-red-600">এই প্রোভাইডারের API কী সেট করা নেই — আগে “API কী” পেজে যোগ করুন।</p>
          )}

          <button
            className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
            disabled={saving || (enabled && !providerKey)}
            onClick={save}
          >
            {saving ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
          </button>
          <AdminToastNotice message={message} kind="info" />
        </div>
      </AiOpsResourceBoundary>
    </div>
  );
}
