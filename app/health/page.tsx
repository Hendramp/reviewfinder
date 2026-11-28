import { createClient } from "@/lib/supabase/server";
import type { SubjectKind, Tag } from "@/lib/types";

const kindLabels: Record<SubjectKind, string> = {
  stay: "Stays",
  hotel: "Hotels",
  lease: "Leases",
  dorm: "Campus dorm halls",
  campus_apartment: "Campus apartments",
};
export default async function HealthPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").select("*").order("kind").order("label");
  const grouped = ((data ?? []) as Tag[]).filter((tag) => ["stay", "hotel", "lease", "dorm", "campus_apartment"].includes(tag.kind)).reduce<Record<string, string[]>>((result, tag) => { result[tag.kind] = [...(result[tag.kind] ?? []), tag.label]; return result; }, {});
  return <div className="page-shell min-h-[70vh] py-10"><p className="eyebrow">Service status</p><h1 className="serif mt-2 text-4xl">Health check</h1>{error ? <pre className="mt-6 whitespace-pre-wrap rounded border border-[var(--border)] bg-[var(--accent-soft)] p-4 text-sm text-[var(--accent)]">{error.message}</pre> : Object.keys(grouped).length ? <div className="mt-6 grid gap-6 sm:grid-cols-2">{Object.entries(grouped).map(([kind, labels]) => <section key={kind} className="border-t border-[var(--line)] pt-3"><h2 className="serif text-xl">{kindLabels[kind as SubjectKind]}</h2><ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">{labels.map((label) => <li key={label}>{label}</li>)}</ul></section>)}</div> : <p className="mt-6 text-sm text-[var(--muted)]">No tags found.</p>}</div>;
}