"use client";

import Link from "next/link";

/** Larkon footer (`footer.footer`, gradient `.footer-text`). */
export function AdminFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer" role="contentinfo" lang="bn">
      <div className="w-full text-center">
        © {year}{" "}
        <Link href="/admin" className="fw-bold footer-text" style={{ fontWeight: 700 }}>
          প্রাণী ডাক্তার
        </Link>{" "}
        · অ্যাডমিন প্যানেল
      </div>
    </footer>
  );
}
