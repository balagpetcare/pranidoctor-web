export function prescriptionStatusBn(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'সক্রিয়';
    case 'VOIDED':
      return 'বাতিল';
    default:
      return status.replace(/_/g, ' ');
  }
}

export function prescriptionStatusBadgeVariant(
  status: string,
): 'success' | 'neutral' | 'danger' {
  if (status === 'ACTIVE') return 'success';
  if (status === 'VOIDED') return 'danger';
  return 'neutral';
}
