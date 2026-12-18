export const SERVICE_KINDS = ["DOCTOR", "AI_TECHNICIAN", "HEALTH_WORKER"] as const;
export type ServiceKind = typeof SERVICE_KINDS[number];

export function parseServiceKind(value: unknown): ServiceKind | "" {
  return SERVICE_KINDS.find(kind => kind === value) ?? "";
}
