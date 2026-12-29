import Link from "next/link";

export default function NotFound() {
  return <div className="pw-container pw-section"><div className="pw-state"><h1>পৃষ্ঠা পাওয়া যায়নি</h1><p>Page not found.</p><Link className="pw-btn pw-btn-primary" href="/">হোম / Home</Link></div></div>;
}
