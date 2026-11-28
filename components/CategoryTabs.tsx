import Link from "next/link";
type CategorySlug = "stays" | "hotels" | "leases" | "colleges";
const categories: { label: string; value: CategorySlug }[] = [
  { label: "Stays", value: "stays" },
  { label: "Hotels", value: "hotels" },
  { label: "Leases", value: "leases" },
  { label: "Colleges & Universities", value: "colleges" },
];

export default function CategoryTabs({ active }: { active: CategorySlug }) {
  return <nav aria-label="Categories" className="flex gap-5 overflow-x-auto border-b border-[var(--line)] text-sm">
    {categories.map((category) => <Link key={category.value} aria-current={active === category.value ? "page" : undefined} href={`/browse?category=${category.value}`} className={`min-h-11 shrink-0 border-b-2 pb-3 no-underline ${active === category.value ? "border-[var(--accent)] font-semibold text-[var(--accent)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"}`}>{category.label}</Link>)}
  </nav>;
}
