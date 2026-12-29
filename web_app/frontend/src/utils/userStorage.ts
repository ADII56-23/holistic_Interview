export function getUserStorageScope(): string {
  if (typeof window === 'undefined') return '';
  try {
    const rawProfile = localStorage.getItem('user_profile');
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed?.id) return String(parsed.id).trim();
      if (parsed?.email) return String(parsed.email).trim().toLowerCase();
    }
    const email = localStorage.getItem('user_email');
    if (email) return email.trim().toLowerCase();
  } catch {
    // ignore storage errors
  }
  return '';
}

export function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}
