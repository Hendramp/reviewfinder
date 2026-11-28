import Link from "next/link";
import ReviewCard from "@/components/ReviewCard";
import { createClient } from "@/lib/supabase/server";
import type { Media, Review, Subject, SubjectKind } from "@/lib/types";

type Params = Promise<{
  category?: string | string[];
  category_filters?: string;
  kind?: string;
  place_type?: string;
  zeros?: string;
  term?: string;
  housing?: string;
  campus?: string;
  q?: string;
}>;
type CategorySlug = "stays" | "hotels" | "leases" | "colleges";

const categorySlugs: CategorySlug[] = ["stays", "hotels", "leases", "colleges"];
const categories: { label: string; value: CategorySlug }[] = [
  { label: "Stays", value: "stays" },
  { label: "Hotels", value: "hotels" },
  { label: "Leases", value: "leases" },
  { label: "Colleges & Universities", value: "colleges" },
];
const categoryKinds: Record<CategorySlug, SubjectKind[]> = {
  stays: ["stay"],
  hotels: ["hotel"],
  leases: ["lease"],
  colleges: ["dorm", "campus_apartment"],
};
const kindCategories: Record<SubjectKind, CategorySlug> = {
  stay: "stays",
  hotel: "hotels",
  lease: "leases",
  dorm: "colleges",
  campus_apartment: "colleges",
};
const categoryLabels: Record<CategorySlug, string> = {
  stays: "stays",
  hotels: "hotels",
  leases: "leases",
  colleges: "colleges & universities",
};
const subjectKinds: SubjectKind[] = ["stay", "hotel", "lease", "dorm", "campus_apartment"];

function isCategorySlug(value: string): value is CategorySlug {
  return categorySlugs.includes(value as CategorySlug);
}

export default async function Browse({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const rawCategories = Array.isArray(params.category) ? params.category : params.category ? [params.category] : [];
  const requestedCategories = [...new Set(rawCategories.filter(isCategorySlug))];
  const requestedKind = subjectKinds.includes(params.kind as SubjectKind) ? params.kind as SubjectKind : null;
  const legacyCategories = requestedKind ? [kindCategories[requestedKind]] : [];
  const selectedCategories = params.category_filters === "1"
    ? requestedCategories
    : requestedCategories.length ? requestedCategories
      : legacyCategories.length ? legacyCategories
        : categorySlugs;
  const requestedHousing = params.housing === "dorm" || params.housing === "campus_apartment" ? params.housing : "";
  const housing = selectedCategories.includes("colleges") ? requestedHousing : "";
  const selectedKinds = [...new Set(selectedCategories.flatMap((category) => categoryKinds[category]))];
  const kinds = housing
    ? selectedKinds.filter((kind) => !categoryKinds.colleges.includes(kind) || kind === housing)
    : selectedKinds;
  const term = kinds.includes("lease") && (params.term === "short" || params.term === "long") ? params.term : "";
  const campus = kinds.includes("campus_apartment") && (params.campus === "on" || params.campus === "off") ? params.campus : "";
  const searchTerm = params.q?.trim().replace(/[%_]/g, " ") ?? "";
  const supabase = await createClient();
  const createSubjectsQuery = (kind: SubjectKind) => {
    let query = supabase.from("subjects").select("*").eq("kind", kind).order("display_name");
    if (kind === "stay" && params.place_type) query = query.eq("place_type", params.place_type);
    if (kind === "campus_apartment" && campus) query = query.eq("campus_status", campus);
    return query;
  };
  const subjectQueries = kinds.flatMap((kind) => {
    if (!searchTerm) return [createSubjectsQuery(kind).limit(120)];
    const pattern = `%${searchTerm}%`;
    return [
      createSubjectsQuery(kind).ilike("display_name", pattern).limit(120),
      createSubjectsQuery(kind).ilike("city", pattern).limit(120),
    ];
  });
  const subjectResults = await Promise.all(subjectQueries);
  const searchError = subjectResults.find((result) => result.error)?.error?.message ?? null;
  const subjects = [...new Map(subjectResults.flatMap((result) => result.data ?? []).map((subject) => [subject.id, subject])).values()] as Subject[];
  const subjectsById = new Map(subjects.map((subject) => [subject.id, subject]));
  const subjectIds = subjects.map((subject) => subject.id);
  const createReviewsQuery = (ids: string[]) => {
    let query = supabase.from("reviews").select("*").in("subject_id", ids).eq("status", "published").order("created_at", { ascending: false });
    if (params.zeros === "true") query = query.eq("rating", 0);
    return query;
  };
  const leaseSubjectIds = term ? subjects.filter((subject) => subject.kind === "lease").map((subject) => subject.id) : [];
  const otherSubjectIds = term ? subjectIds.filter((id) => !leaseSubjectIds.includes(id)) : subjectIds;
  const reviewQueries = term
    ? [
      ...(otherSubjectIds.length ? [createReviewsQuery(otherSubjectIds).limit(48)] : []),
      ...(leaseSubjectIds.length ? [
        (term === "short"
          ? createReviewsQuery(leaseSubjectIds).lt("lease_months", 12)
          : createReviewsQuery(leaseSubjectIds).gte("lease_months", 12)).limit(48),
      ] : []),
    ]
    : subjectIds.length ? [createReviewsQuery(subjectIds).limit(48)] : [];
  const reviewResults = await Promise.all(reviewQueries);
  const reviewError = reviewResults.find((result) => result.error)?.error?.message ?? null;
  const reviews = reviewResults.flatMap((result) => result.data ?? [])
    .sort((left, right) => right.created_at.localeCompare(left.created_at))
    .slice(0, 48) as Review[];
  const visibleReviews = reviews.filter((review) => {
    const subject = subjectsById.get(review.subject_id);
    if (!subject) return false;
    if (subject.kind !== "lease" || !term) return true;
    return review.lease_months !== null && (term === "short" ? review.lease_months < 12 : review.lease_months >= 12);
  });
  const reviewIds = visibleReviews.map((review) => review.id);
  const { data: media } = reviewIds.length
    ? await supabase.from("media").select("*").in("review_id", reviewIds).eq("kind", "photo").eq("status", "ready").order("position")
    : { data: [] as Media[] };
  const mediaByReview = new Map<string, Media[]>();
  for (const photo of media ?? []) mediaByReview.set(photo.review_id, [...(mediaByReview.get(photo.review_id) ?? []), photo]);
  const browseLabel = selectedCategories.length === 1 ? categoryLabels[selectedCategories[0]] : "all places";

  return <div className="page-shell min-h-[70vh] py-10 browse-page">
    <div className="browse-heading"><p className="eyebrow">The places, honestly reviewed</p><h1 className="serif mt-2 text-4xl">Browse {browseLabel}</h1><p className="mt-2 text-sm text-[var(--muted)]">Take your time. You can read everything without an account.</p></div>
    <section className="browse-layout mt-8">
      <aside className="browse-sidebar" aria-label="Browse filters">
        <form className="browse-filters">
          <input type="hidden" name="category_filters" value="1" />
          <fieldset className="browse-category-filter">
            <legend className="eyebrow">Find your kind of place.</legend>
            <div className="browse-category-options">{categories.map((category) => <label key={category.value} className="browse-category-choice"><input type="checkbox" name="category" value={category.value} defaultChecked={selectedCategories.includes(category.value)} />{category.label}</label>)}</div>
          </fieldset>
          <label className="grid gap-1 text-xs text-[var(--muted)]">Search by name or city<input type="search" name="q" defaultValue={params.q ?? ""} placeholder="Name or city" className="field py-2" /></label>
          {selectedKinds.includes("stay") && <label className="grid gap-1 text-xs text-[var(--muted)]">Place type<select name="place_type" defaultValue={params.place_type ?? ""} className="field min-w-36 py-2"><option value="">Any</option><option value="whole">Entire place</option><option value="private">Private room</option><option value="shared">Shared room</option></select></label>}
          {selectedKinds.includes("lease") && <fieldset className="grid gap-1 text-xs text-[var(--muted)]"><legend>Lease length</legend><div className="grid gap-2"><label className="flex min-h-11 items-center gap-2"><input type="radio" name="term" value="short" defaultChecked={term === "short"} />Short-term (under a year)</label><label className="flex min-h-11 items-center gap-2"><input type="radio" name="term" value="long" defaultChecked={term === "long"} />Long-term (a year or more)</label></div></fieldset>}
          {selectedCategories.includes("colleges") && <label className="grid gap-1 text-xs text-[var(--muted)]">Housing type<select name="housing" defaultValue={housing} className="field min-w-36 py-2"><option value="">All</option><option value="dorm">Campus dorm hall</option><option value="campus_apartment">Campus apartment</option></select></label>}
          {kinds.includes("campus_apartment") && <label className="grid gap-1 text-xs text-[var(--muted)]">Campus<select name="campus" defaultValue={campus} className="field min-w-36 py-2"><option value="">On or off campus</option><option value="on">On campus</option><option value="off">Off campus</option></select></label>}
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="zeros" value="true" defaultChecked={params.zeros === "true"} />Has zero-star reviews</label>
          <button className="button button-secondary">{searchTerm ? "Search & apply filters" : "Apply filters"}</button>
        </form>
      </aside>
      <div className="browse-feed">
        <div className="browse-feed-heading"><div><p className="eyebrow">The review journal</p><h2 className="serif mt-2 text-3xl sm:text-4xl">Latest field notes</h2></div><p className="max-w-sm text-sm leading-6 text-[var(--muted)]">Firsthand stories from the places people stay, live, and study.</p></div>
        {searchError && <p role="alert" className="mt-4 text-sm text-[var(--accent)]">Could not load places: {searchError}</p>}
        {reviewError && <p role="alert" className="mt-4 text-sm text-[var(--accent)]">Could not load reviews: {reviewError}</p>}
        {visibleReviews.length ? <div className="browse-review-list grid gap-5">{visibleReviews.map((review) => <ReviewCard key={review.id} review={review} subject={subjectsById.get(review.subject_id)} photos={(mediaByReview.get(review.id) ?? []).slice(0, 1)} bodyLimit={420} editorial />)}</div> : searchError || reviewError ? null : <div className="empty-state mt-6"><p className="eyebrow">A lovely place to begin</p><p className="serif mt-1 text-3xl">{searchTerm || selectedCategories.length === 0 ? "No matching places yet." : "No reviews here yet. Be the first."}</p><p className="mt-2 max-w-lg text-sm leading-6 text-[var(--muted)]">The best recommendations start with one person taking the time to share what it was really like.</p><Link className="button mt-5" href="/write">Write the first review <span aria-hidden="true">↗</span></Link></div>}
      </div>
    </section>
  </div>;
}
