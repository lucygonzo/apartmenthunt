"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { fetchApartments } from "@/lib/apartment-service";
import { useApartmentStore } from "@/state/use-apartment-store";
import { ManagerCard } from "@/components/manager/manager-card";

type SortKey = "score" | "price";
type FilterView = "liked" | "rejected";

export default function ManagerPage() {
  const [sortBy, setSortBy] = useState<SortKey>("score");
  const [filterView, setFilterView] = useState<FilterView>("liked");
  const { apartments, hydrate, updateScore, updateNotes } = useApartmentStore();

  useEffect(() => {
    if (!apartments.length) {
      fetchApartments().then(hydrate);
    }
  }, [apartments.length, hydrate]);

  const filteredApartments = useMemo(() => {
    let filtered: typeof apartments;
    
    if (filterView === "liked") {
      filtered = apartments.filter((apt) => apt.status === "interested");
    } else {
      // Rejected includes both explicitly rejected AND unavailable
      filtered = apartments.filter(
        (apt) => apt.status === "rejected" || apt.unavailable,
      );
    }

    return filtered.sort((a, b) => {
      if (sortBy === "score") {
        return (b.score ?? 0) - (a.score ?? 0);
      }
      return a.price - b.price;
    });
  }, [apartments, sortBy, filterView]);

  const interested = useMemo(() => {
    return apartments.filter((apt) => apt.status === "interested");
  }, [apartments]);

  const rejected = useMemo(() => {
    return apartments.filter(
      (apt) => apt.status === "rejected" || apt.unavailable,
    );
  }, [apartments]);

  const averageScore =
    interested.length > 0
      ? Math.round(
          interested.reduce((sum, apt) => sum + (apt.score ?? 0), 0) /
            interested.length,
        )
      : null;

  return (
    <div className="flex flex-1 flex-col gap-6 pb-24">
      <section className="paper-card space-y-4 px-5 py-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="label-sm text-muted">Apartment manager</p>
            <h1 className="headline-lg">Decision dashboard</h1>
            <p className="body-sm text-muted">
              {filterView === "liked"
                ? "Auto-syncing list of every apartment you liked."
                : "Apartments you rejected or are no longer available."}
            </p>
          </div>
          <Link
            href="/intake"
            className="rounded-full border border-[var(--color-border)] px-4 py-2 body-sm font-semibold text-muted"
          >
            Back to intake
          </Link>
        </div>

        <div className="flex gap-2">
          {(["liked", "rejected"] as FilterView[]).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setFilterView(view)}
              className={`flex-1 rounded-full px-4 py-2 body-sm font-semibold ${
                filterView === view
                  ? "bg-[var(--color-text)] text-[var(--color-card)]"
                  : "border border-[var(--color-border)] text-muted"
              }`}
            >
              {view === "liked" ? "Liked" : "Rejected"}
              {view === "liked" && (
                <span className="ml-2 text-xs">({interested.length})</span>
              )}
              {view === "rejected" && (
                <span className="ml-2 text-xs">({rejected.length})</span>
              )}
            </button>
          ))}
        </div>

        {filterView === "liked" && (
          <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[var(--color-soft)] p-4">
            <div>
              <p className="label-sm text-muted">Saved</p>
              <p className="headline-lg">{interested.length}</p>
            </div>
            <div>
              <p className="label-sm text-muted">Avg score</p>
              <p className="headline-lg">{averageScore ?? "–"}</p>
            </div>
            <div>
              <p className="label-sm text-muted">Oldest update</p>
              <p className="body-md">
                {interested[interested.length - 1]?.updatedAt
                  ? new Date(
                      interested[interested.length - 1].updatedAt,
                    ).toLocaleDateString()
                  : "—"}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <p className="label-sm text-muted">Sort</p>
          {(["score", "price"] as SortKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSortBy(key)}
              className={`rounded-full px-4 py-2 body-sm font-semibold ${
                sortBy === key
                  ? "bg-[var(--color-text)] text-[var(--color-card)]"
                  : "border border-[var(--color-border)] text-muted"
              }`}
            >
              {key === "score" ? "Score" : "Price"}
            </button>
          ))}
        </div>
      </section>

      {filteredApartments.length === 0 ? (
        <div className="paper-card flex flex-1 items-center justify-center px-5 py-16 text-center">
          <div>
            <p className="headline-lg">
              {filterView === "liked"
                ? "No interested apartments yet."
                : "No rejected apartments."}
            </p>
            <p className="body-md text-muted">
              {filterView === "liked"
                ? "Swipe through Intake to add your first shortlist."
                : "Rejected apartments and unavailable listings will appear here."}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4 pb-12">
          {filteredApartments.map((apartment) => (
            <ManagerCard
              key={apartment.id}
              apartment={apartment}
              onScoreChange={(score) => updateScore(apartment.id, score)}
              onNotesChange={(notes) =>
                updateNotes(apartment.id, notes.trim() ? notes.trim() : null)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

