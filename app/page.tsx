import Link from "next/link";
import ReviewCard from "@/components/ReviewCard";
import { searchSubjects } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import type { Media, Subject, SubjectKind } from "@/lib/types";

type Params = Promise<{ q?: string }>;
const categories = [
  { label: "Stays", slug: "stays", description: "Airbnb, Vrbo, and Furnished Finder" },
  { label: "Hotels", slug: "hotels", description: "See the reviews they like to hide" },
  { label: "Leases", slug: "leases", description: "Apartments for any term length" },
  { label: "Colleges & Universities", slug: "colleges", description: "Campus dorm halls and campus apartments" },
];
const kindLabels: Record<SubjectKind, string> = {
  stay: "Stay",
  hotel: "Hotel",
  lease: "Lease",
  dorm: "Campus dorm hall",
  campus_apartment: "Campus apartment",
};
const subjectKinds: SubjectKind[] = ["stay", "hotel", "lease", "dorm", "campus_apartment"];

function isSubjectKind(kind: unknown): kind is SubjectKind {
  return typeof kind === "string" && subjectKinds.some((subjectKind) => subjectKind === kind);
}

export default async function Home({ searchParams }: { searchParams: Params }) {
  const { q = "" } = await searchParams;
  const supabase = await createClient();
  const [results, recentResult] = await Promise.all([
    q ? searchSubjects(q) : Promise.resolve([]),
    supabase.from("reviews").select("*").eq("status", "published").order("created_at", { ascending: false }).limit(24),
  ]);
  const initialReviews = recentResult.data ?? [];
  const initialIds = [...new Set(initialReviews.map((review) => review.subject_id))];
  const { data: initialSubjects } = initialIds.length
    ? await supabase.from("subjects").select("*").in("id", initialIds)
    : { data: [] as Subject[] };
  const subjects = new Map((initialSubjects ?? []).map((subject) => [subject.id, subject]));
  const recent = initialReviews.filter((review) => isSubjectKind(subjects.get(review.subject_id)?.kind));
  const recentIds = recent.map((review) => review.id);
  const { data: media } = recentIds.length
    ? await supabase.from("media").select("*").in("review_id", recentIds).eq("kind", "photo").eq("status", "ready").order("position")
    : { data: [] as Media[] };
  const mediaByReview = new Map<string, Media[]>();
  for (const photo of media ?? []) mediaByReview.set(photo.review_id, [...(mediaByReview.get(photo.review_id) ?? []), photo]);
  const visibleResults: Subject[] = results.filter((subject): subject is Subject => isSubjectKind(subject.kind));

  return <div className="page-shell home-page pb-16">
    <section className="home-hero mt-6 py-10 sm:mt-10 sm:py-16">
      <div className="home-hero-layout">
        <div className="hero-copy fade-in"><p className="hero-kicker"><span aria-hidden="true" />Real places. Real experiences.</p><h1 className="serif mt-5 max-w-3xl text-5xl leading-[.98] sm:text-7xl lg:text-8xl">Pillow talk,<br /><em>unfiltered.</em></h1><p className="mt-6 max-w-xl text-base leading-7 text-[var(--muted)]">Honest reviews from people who were really there, with photos to show what a stay, hotel, lease, or campus home was actually like.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row"><Link href="/write" className="button">Write a review <span aria-hidden="true">↗</span></Link><Link href="/browse?category=stays" className="button button-secondary">Browse stays</Link></div>
          <div className="hero-signals mt-7"><span><strong>01</strong> Original listing links</span><span><strong>02</strong> Reviewer photos</span><span><strong>03</strong> The full 0–5 star scale</span></div>
        </div>
        <aside className="home-proof fade-in" aria-label="What makes a useful review">
          <div className="flex items-center gap-3"><span className="eyebrow">The useful details</span><span className="home-proof-rule" aria-hidden="true" /></div>
          <h2 className="serif mt-5 text-3xl leading-tight sm:text-4xl">More than a<br />star rating.</h2>
          <p className="mt-3 max-w-xs text-sm leading-6 text-[var(--muted)]">A clearer picture of the place before you commit.</p>
          <ul className="mt-7 grid gap-0">
            <li><span className="hero-detail-icon" aria-hidden="true">↗</span><span><strong>Go to the source</strong><small>Every place links to its original listing.</small></span></li>
            <li><span className="hero-detail-icon" aria-hidden="true">▧</span><span><strong>See the real space</strong><small>Reviews can include photos from the visit.</small></span></li>
            <li><span className="hero-detail-icon" aria-hidden="true">0–5</span><span><strong>Room for the true experience</strong><small>Good, bad, and everything between.</small></span></li>
          </ul>
        </aside>
      </div>
    </section>
    <section className="home-categories py-12 sm:py-16"><div className="home-section-heading"><p className="eyebrow">Start with the kind of place</p><h2 className="serif mt-2 text-3xl sm:text-4xl">Find your kind of place.</h2></div>
      <div className="home-category-list">{categories.map((category, index) => <Link key={category.slug} href={`/browse?category=${category.slug}`} className="home-category-link group">
        <span className="home-category-index">0{index + 1}</span><span className="home-category-name serif">{category.label}</span><span className="home-category-description">{category.description}</span><span className="home-category-arrow" aria-hidden="true">↗</span>
      </Link>)}</div>
    </section>
    <section id="search" className="home-search scroll-mt-6 py-10 sm:py-12">
      <div className="home-search-heading"><div><p className="eyebrow">Find a place</p><h2 className="serif mt-2 text-3xl sm:text-4xl">Search the reviews</h2></div><Link href="/browse?category=stays" className="text-sm font-semibold text-[var(--accent)]">Browse all places →</Link></div>
      <form className="home-search-form mt-6 flex max-w-2xl gap-2"><input className="field home-search-field min-w-0" name="q" defaultValue={q} placeholder="Name or city" aria-label="Search by name or city" /><button className="button">Search</button></form>
      {q && <div className="mt-4 space-y-2">{visibleResults.length ? visibleResults.map((subject) => <Link key={subject.id} href={`/s/${subject.id}`} className="flex min-h-11 justify-between gap-3 border-b border-[var(--line)] py-3 text-sm no-underline"><span className="break-words">{subject.display_name}</span><span className="shrink-0 text-[var(--muted)]">{subject.city ?? kindLabels[subject.kind]}</span></Link>) : <div className="empty-state mt-5"><p className="eyebrow">A fresh start</p><p className="serif mt-1 text-2xl">No place by that name yet.</p><Link className="button mt-4" href={`/write?input=${encodeURIComponent(q)}`}>Start its first review</Link></div>}</div>}
    </section>
    <section className="home-reviews py-8 sm:py-10"><div className="home-section-heading"><div><p className="eyebrow">The review journal</p><h2 className="serif mt-2 text-3xl sm:text-4xl">Latest field notes</h2></div><p className="max-w-sm text-sm leading-6 text-[var(--muted)]">Firsthand stories from the places people stay, live, and study.</p></div>
      <div className="grid gap-5">{recent.map((review) => <ReviewCard key={review.id} review={review} subject={subjects.get(review.subject_id)} photos={(mediaByReview.get(review.id) ?? []).slice(0, 1)} bodyLimit={420} editorial />)}{recent.length === 0 && <div className="empty-state mt-6"><p className="eyebrow">The first page is yours</p><p className="serif mt-1 text-2xl">No reviews here yet.</p><p className="mt-2 max-w-md text-sm text-[var(--muted)]">Every place has a story. Yours can be the first one people read.</p><Link className="button mt-4" href="/write">Write the first review</Link></div>}</div>
    </section>
  </div>;
}
