import Image from "next/image";
import type { Apartment } from "@/types/apartment";
import { formatCurrency, formatDate } from "@/lib/format";
import { useModal } from "@/context/ModalContext";

type ManagerCardProps = {
  apartment: Apartment;
  onScoreChange: (score: number) => void;
  onNotesChange: (notes: string) => void;
};

export function ManagerCard({
  apartment,
  onScoreChange,
  onNotesChange,
}: ManagerCardProps) {
  const { openModal } = useModal();
  const priceDelta =
    typeof apartment.previousPrice === "number"
      ? apartment.price - apartment.previousPrice
      : null;

  const deltaLabel =
    priceDelta !== null && priceDelta !== 0
      ? `${priceDelta > 0 ? "+" : "-"}${formatCurrency(Math.abs(priceDelta))}`
      : null;

  return (
    <article
      className="space-y-4 rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-[0_12px_30px_rgba(66,30,79,0.05)] transition hover:shadow-[0_16px_40px_rgba(66,30,79,0.12)]"
      onClick={() => openModal(apartment.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          openModal(apartment.id);
        }
      }}
    >
      <div className="flex gap-4">
        <div className="relative h-28 w-28 overflow-hidden rounded-2xl">
          <Image
            src={apartment.images[0]}
            alt={apartment.address}
            fill
            className="object-cover"
            sizes="112px"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div>
            <p className="label-sm text-muted">{apartment.neighborhood}</p>
            <h3 className="title-md">{apartment.address}</h3>
          </div>
          <div className="flex items-center gap-3">
            <p className="headline-lg text-accent">
              {formatCurrency(apartment.price)}
            </p>
            {deltaLabel && (
              <span
                className={`pill ${
                  priceDelta && priceDelta < 0
                    ? "bg-[var(--color-positive)] text-[var(--color-text)]"
                    : "bg-[var(--color-soft)] text-accent"
                }`}
              >
                {priceDelta < 0 ? "Price drop" : "Price rise"} · {deltaLabel}
              </span>
            )}
            {apartment.unavailable && (
              <span className="pill bg-[var(--color-border)] text-muted">
                Unavailable
              </span>
            )}
          </div>
          <p className="body-sm text-muted">{apartment.unitType}</p>
          <p className="body-sm text-muted">
            Available {formatDate(apartment.moveInDate)}
          </p>
        </div>
      </div>
          <div
            className="space-y-3 rounded-2xl bg-[var(--color-soft)] p-4"
            onClick={(event) => event.stopPropagation()}
          >
        <div className="flex items-center justify-between">
          <span className="label-sm text-muted">Score</span>
          <span className="title-md">{apartment.score ?? "–"}/10</span>
        </div>
        <input
          type="range"
          min={1}
          max={10}
          value={apartment.score ?? 5}
          onChange={(event) => onScoreChange(Number(event.target.value))}
          className="w-full accent-[var(--color-accent)]"
        />
      </div>
        <div className="space-y-2" onClick={(event) => event.stopPropagation()}>
        <label className="label-sm text-muted" htmlFor={`notes-${apartment.id}`}>
          Notes
        </label>
        <textarea
          id={`notes-${apartment.id}`}
          defaultValue={apartment.notes ?? ""}
          onBlur={(event) => onNotesChange(event.target.value)}
          placeholder="Add context, reminders, or follow-ups."
          className="w-full rounded-2xl border border-[var(--color-border)] bg-transparent p-3 body-md focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          rows={3}
        />
      </div>
      <div
        className="grid grid-cols-3 gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        {["Messaged", "Called", "Tour"].map((action) => (
          <button
            key={action}
            type="button"
            className={`rounded-2xl border border-[var(--color-border)] px-3 py-2 body-sm font-semibold ${
              action === "Tour"
                ? "bg-[var(--color-positive)]"
                : "bg-[var(--color-soft)]"
            }`}
          >
            {action}
          </button>
        ))}
      </div>
    </article>
  );
}

