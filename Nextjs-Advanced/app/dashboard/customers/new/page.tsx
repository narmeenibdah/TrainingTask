import { workspace } from "@/lib/data";
import { notFound } from "next/navigation";
import Editor from "../../editor";
export const metadata = { title: "New customer" };
export default async function New({
  searchParams,
}: {
  searchParams: Promise<{ company?: string }>;
}) {
  const { store, admin } = await workspace();
  if (!admin) notFound();
  const { company } = await searchParams;
  const options = store.companies();
  return (
    <Editor
      initialCompany={options.find((c) => String(c.id) === company)?.id}
      companies={options.map(({ id, name }) => ({ id, name }))}
    />
  );
}
