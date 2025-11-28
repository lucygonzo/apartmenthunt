import Image from "next/image";
import Link from "next/link";
import type { Apartment } from "@/types/apartment";
import { formatCurrency, formatDate } from "@/lib/format";

type IntakeCardProps = {
  apartment: Apartment;
};

export function IntakeCard({ apartment }: IntakeCardProps) {
  return (
    <article className="paper-card overflow-hidden">
      <div className="relative h-64 w-full">
        <Image
          src={apartment.images[0]}
          alt={apartment.address}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        <span className="pill absolute left-4 top-4 bg-[var(--color-soft)] text-accent">
          New listing
        </span>
      </div>
      <div className="space-y-4 px-5 py-5">
        <header className="space-y-1">
          <p className="label-sm text-muted">#{apartment.id}</p>
          <h2 className="headline-lg">{apartment.address}</h2>
          <p className="body-sm text-muted">{apartment.neighborhood}</p>
        </header>
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-soft)] px-4 py-3">
          <div>
            <p className="label-sm text-muted">Monthly</p>
            <p className="title-md text-accent">{formatCurrency(apartment.price)}</p>
          </div>
          <div>
            <p className="label-sm text-muted">Move-in</p>
            <p className="body-md">{formatDate(apartment.moveInDate)}</p>
          </div>
          <div>
            <p className="label-sm text-muted">Layout</p>
            <p className="body-md">{apartment.unitType}</p>
          </div>
          <div>
            <p className="label-sm text-muted">Source</p>
            <Link
              href={apartment.link}
              target="_blank"
              className="body-md underline"
            >
              {apartment.source}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

