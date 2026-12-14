import { ensureAiCenterAccess } from '@/lib/admin-auth/ai-ops-guard';
import { AnimalVisionPanel } from '@/components/admin/ai-ops/AnimalVisionPanel';

export default async function AiOpsAnimalVisionPage() {
  await ensureAiCenterAccess('ai.manage');
  return <AnimalVisionPanel />;
}
