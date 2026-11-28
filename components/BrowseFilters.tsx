"use client";

import { useRef, useState } from "react";

type Category = { label: string; value: string };
type Props = {
  categories: Category[];
  selectedCategories: string[];
  searchValue: string;
  placeType: string;
  term: string;
  housing: string;
  campus: string;
  zeros: boolean;
};

export default function BrowseFilters({ categories, selectedCategories: initialCategories, searchValue, placeType, term, housing: initialHousing, campus, zeros }: Props) {
  const [selectedCategories, setSelectedCategories] = useState(initialCategories);
  const [housing, setHousing] = useState(initialHousing);
  const formRef = useRef<HTMLFormElement>(null);
  const collegesSelected = selectedCategories.includes("colleges");

  function toggleCategory(category: string, checked: boolean) {
    setSelectedCategories((current) => checked
      ? [...current, category]
      : current.filter((value) => value !== category));
    queueMicrotask(() => formRef.current?.requestSubmit());
  }

  return <form ref={formRef} className="browse-filters" method="get">
    <input type="hidden" name="category_filters" value="1" />
    <fieldset className="browse-category-filter">
      <legend className="eyebrow">Find your kind of place.</legend>
      <div className="browse-category-options">{categories.map((category) => <label key={category.value} className="browse-category-choice"><input type="checkbox" name="category" value={category.value} checked={selectedCategories.includes(category.value)} onChange={(event) => toggleCategory(category.value, event.target.checked)} />{category.label}</label>)}</div>
    </fieldset>
    <label className="grid gap-1 text-xs text-[var(--muted)]">Search by name or city<input type="search" name="q" defaultValue={searchValue} placeholder="Name or city" className="field py-2" /></label>
    {selectedCategories.includes("stays") && <label className="grid gap-1 text-xs text-[var(--muted)]">Place type<select name="place_type" defaultValue={placeType} className="field min-w-36 py-2"><option value="">Any</option><option value="whole">Entire place</option><option value="private">Private room</option><option value="shared">Shared room</option></select></label>}
    {selectedCategories.includes("leases") && <fieldset className="grid gap-1 text-xs text-[var(--muted)]"><legend>Lease length</legend><div className="grid gap-2"><label className="flex min-h-11 items-center gap-2"><input type="radio" name="term" value="short" defaultChecked={term === "short"} />Short-term (under a year)</label><label className="flex min-h-11 items-center gap-2"><input type="radio" name="term" value="long" defaultChecked={term === "long"} />Long-term (a year or more)</label></div></fieldset>}
    {collegesSelected && <label className="grid gap-1 text-xs text-[var(--muted)]">Housing type<select name="housing" value={housing} onChange={(event) => setHousing(event.target.value)} className="field min-w-36 py-2"><option value="">All</option><option value="dorm">Campus dorm hall</option><option value="campus_apartment">Campus apartment</option></select></label>}
    {collegesSelected && housing !== "dorm" && <label className="grid gap-1 text-xs text-[var(--muted)]">Campus<select name="campus" defaultValue={campus} className="field min-w-36 py-2"><option value="">On or off campus</option><option value="on">On campus</option><option value="off">Off campus</option></select></label>}
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="zeros" value="true" defaultChecked={zeros} />Has zero-star reviews</label>
    <button className="button button-secondary">{searchValue.trim() ? "Search & apply filters" : "Apply filters"}</button>
  </form>;
}
