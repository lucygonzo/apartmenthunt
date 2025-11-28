"use client";

import { useEffect, useMemo, useRef } from "react";
import { fetchApartments } from "@/lib/apartment-service";
import { useApartmentStore } from "@/state/use-apartment-store";
import { IntakeCard } from "@/components/intake/intake-card";

export default function IntakePage() {
  const noteRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    apartments,
    intakeQueue,
    intakeIndex,
    hydrate,
    reviewCurrent,
    updateNotes,
  } = useApartmentStore();

  useEffect(() => {
    if (!apartments.length) {
      fetchApartments().then(hydrate);
    }
  }, [apartments.length, hydrate]);

  const currentId = intakeQueue[intakeIndex];
  const currentApartment = apartments.find((apt) => apt.id === currentId);
  const remaining = intakeQueue.length - intakeIndex;

  const interestedCount = useMemo(
    () => apartments.filter((apt) => apt.status === "interested").length,
    [apartments],
  );
  const rejectedCount = useMemo(
    () => apartments.filter((apt) => apt.status === "rejected").length,
    [apartments],
  );

  const handleDecision = (decision: "interested" | "rejected") => {
    if (currentApartment) {
      const noteValue = noteRef.current?.value ?? "";
      if (noteValue !== (currentApartment.notes ?? "")) {
        updateNotes(
          currentApartment.id,
          noteValue.trim() ? noteValue.trim() : null,
        );
      }
    }
    reviewCurrent(decision);
  };

  return (
    <div className="flex flex-1 flex-col gap-6 pb-24">
      <section className="paper-card space-y-4 px-5 py-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="label-sm text-muted">Intake queue</p>
            <h1 className="headline-lg">Tinder for apartments</h1>
          </div>
          <span className="pill bg-[var(--color-soft)] text-muted">
            {remaining} left
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--color-border)]/50">
          <div
            className="h-full rounded-full bg-[var(--color-positive)] transition-all"
            style={{
              width: intakeQueue.length
                ? `${(intakeIndex / intakeQueue.length) * 100}%`
                : "0%",
            }}
          />
        </div>
      </section>

      {!currentApartment ? (
        <div className="paper-card flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
          <p className="headline-lg">All caught up!</p>
          <p className="body-md text-muted">
            Revisit the Manager tab to plan next actions.
          </p>
        </div>
      ) : (
        <>
          <IntakeCard apartment={currentApartment} />

          <div className="space-y-2 rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
            <label className="label-sm text-muted" htmlFor="note-field">
              Add note (optional)
            </label>
            <textarea
              id="note-field"
              key={currentApartment.id}
              defaultValue={currentApartment.notes ?? ""}
              ref={noteRef}
              onBlur={(event) =>
                currentApartment &&
                updateNotes(
                  currentApartment.id,
                  event.target.value.trim() ? event.target.value.trim() : null,
                )
              }
              rows={3}
              placeholder="Tour availability, concerns, or next steps..."
              className="body-md w-full rounded-2xl border border-[var(--color-border)] bg-transparent p-3 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleDecision("rejected")}
              className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-soft)] px-4 py-4 body-md font-semibold text-muted"
            >
              No • Reject
            </button>
            <button
              type="button"
              onClick={() => handleDecision("interested")}
              className="rounded-3xl bg-[var(--color-positive)] px-4 py-4 body-md font-semibold text-[var(--color-text)]"
            >
              Yes • Interested
            </button>
          </div>
        </>
      )}

      <section className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] px-5 py-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="label-sm text-muted">Status</p>
            <p className="headline-lg">Decision log</p>
          </div>
          <span className="pill bg-[var(--color-soft)] text-muted">
            {interestedCount + rejectedCount} reviewed
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[var(--color-soft)] p-4">
            <p className="label-sm text-muted">Interested</p>
            <p className="headline-lg text-positive">{interestedCount}</p>
          </div>
          <div className="rounded-2xl bg-[var(--color-soft)] p-4">
            <p className="label-sm text-muted">Rejected</p>
            <p className="headline-lg text-accent">{rejectedCount}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

