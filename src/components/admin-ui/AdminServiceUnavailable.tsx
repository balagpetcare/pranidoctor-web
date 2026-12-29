/** Shown when the backend API (BACKEND_URL) refuses connections during an admin render. */
export function AdminServiceUnavailable() {
  return (
    <main
      className="flex min-h-screen items-center justify-center p-6"
      lang="bn"
    >
      <div className="max-w-md space-y-3 rounded-xl border border-[var(--pd-admin-border)] p-6 text-center">
        <h1 className="text-lg font-semibold">
          সার্ভার এখন উপলব্ধ নয়
          <span className="block text-sm font-normal text-[var(--pd-admin-muted)]">
            Service temporarily unavailable
          </span>
        </h1>
        <p className="text-sm text-[var(--pd-admin-muted)]">
          অ্যাডমিন ব্যাকএন্ড API-তে সংযোগ করা যায়নি। ব্যাকএন্ড চালু করে আবার চেষ্টা করুন।
          <span className="block">The admin backend API is unreachable. Start the backend, then reload.</span>
        </p>
        <a className="inline-block text-sm underline" href="/api/admin/health">
          health check
        </a>
      </div>
    </main>
  );
}
