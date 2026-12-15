import Link from "next/link";
export default function Missing() {
  return (
    <section className="empty">
      <h1>Customer unavailable</h1>
      <Link href="/dashboard/customers">Back to customers</Link>
    </section>
  );
}
