import Link from "next/link";
export default function Missing() {
  return (
    <section className="empty">
      <h1>Record unavailable</h1>
      <Link href="/dashboard">Return to overview</Link>
    </section>
  );
}
