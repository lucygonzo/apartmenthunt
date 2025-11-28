"use client";

import Image from "next/image";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Apartment } from "@/types/apartment";
import { useModal } from "@/context/ModalContext";
import { useApartmentStore } from "@/state/use-apartment-store";
import { formatCurrency, formatDate } from "@/lib/format";

const positiveTags = [
  "Great location",
  "Love the layout",
  "Good price",
  "Quiet area",
  "Natural light",
  "Modern updates",
  "Good amenities",
  "Pet friendly",
  "Good storage",
  "Nice views",
];

const negativeTags = [
  "Too expensive",
  "No parking",
  "Too small",
  "Busy street",
  "Old appliances",
  "Far from transit",
  "No laundry",
  "Dark interior",
  "Bad layout",
  "High utilities",
];

export function FullScreenListingModal() {
  const { listingId, isOpen, closeModal } = useModal();
  const { apartments } = useApartmentStore();
  const apartment = useMemo(
    () => apartments.find((apt) => apt.id === listingId) ?? null,
    [apartments, listingId],
  );

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleBackgroundClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      closeModal();
    }
  };

  if (!isOpen || !apartment) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 px-0 sm:px-4"
      onClick={handleBackgroundClick}
    >
      <ListingSheet
        key={apartment.id}
        apartment={apartment}
        onClose={closeModal}
      />
    </div>
  );
}

type ListingSheetProps = {
  apartment: Apartment;
  onClose: () => void;
};

function ListingSheet({ apartment, onClose }: ListingSheetProps) {
  const { updateScore, updateNotes } = useApartmentStore();
  const [imageIndex, setImageIndex] = useState(0);
  const [noteDraft, setNoteDraft] = useState(apartment.notes ?? "");
  const [activities, setActivities] = useState<string[]>([]);
  const [activityInput, setActivityInput] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const ratingRef = useRef<HTMLDivElement | null>(null);
  const notesRef = useRef<HTMLDivElement | null>(null);
  const activitiesRef = useRef<HTMLDivElement | null>(null);
  const tagsRef = useRef<HTMLDivElement | null>(null);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleActivitySubmit = () => {
    if (!activityInput.trim()) return;
    setActivities((prev) => [...prev, activityInput.trim()]);
    setActivityInput("");
    scrollToSection(activitiesRef);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
    scrollToSection(tagsRef);
  };

  const images = apartment.images.length
    ? apartment.images
    : [
        "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1200&q=80",
      ];

  const rating = apartment.score ?? 0;

  return (
    <div className="safe-area-bottom relative flex h-[96vh] w-full max-w-md flex-col rounded-t-[32px] bg-[var(--color-card)] shadow-2xl transition-transform duration-300 ease-out sm:max-w-lg">
      <button
        type="button"
        className="absolute right-5 top-4 rounded-full bg-[var(--color-soft)] p-2 text-muted"
        onClick={onClose}
        aria-label="Close modal"
      >
        <X className="h-5 w-5" />
      </button>
      <div className="h-1 w-16 self-center rounded-full bg-[var(--color-border)]/70 pt-2" />
      <div className="flex-1 overflow-y-auto px-5 pb-6">
        <section className="space-y-3 pt-4">
          <div className="relative h-64 w-full overflow-hidden rounded-3xl">
            <Image
              src={images[imageIndex]}
              alt={apartment.address}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
            />
            <div className="absolute left-4 top-4 rounded-full bg-[var(--color-positive)] px-3 py-1 text-sm font-semibold text-[var(--color-text)]">
              New Listing
            </div>
            {images.length > 1 && (
              <Fragment>
                <button
                  type="button"
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-muted shadow"
                  onClick={() =>
                    setImageIndex((prev) =>
                      prev === 0 ? images.length - 1 : prev - 1,
                    )
                  }
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-muted shadow"
                  onClick={() =>
                    setImageIndex((prev) =>
                      prev === images.length - 1 ? 0 : prev + 1,
                    )
                  }
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </Fragment>
            )}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
              {imageIndex + 1} / {images.length}
            </div>
          </div>
          <div className="space-y-1">
            <p className="label-sm text-muted">#{apartment.id}</p>
            <h2 className="headline-xl">{apartment.address}</h2>
            <p className="body-sm text-muted">{apartment.neighborhood}</p>
            <p className="headline-lg text-accent">
              {formatCurrency(apartment.price)}{" "}
              <span className="body-md text-muted">per month</span>
            </p>
          </div>
          <div className="space-y-2 rounded-3xl bg-[var(--color-soft)] p-4">
            <div className="grid grid-cols-2 gap-3 body-md">
              <div>
                <p className="label-sm text-muted">Bed / Bath</p>
                <p>{apartment.unitType}</p>
              </div>
              <div>
                <p className="label-sm text-muted">Move-in</p>
                <p>{formatDate(apartment.moveInDate)}</p>
              </div>
              <div>
                <p className="label-sm text-muted">Source</p>
                <p className="capitalize">{apartment.source}</p>
              </div>
              <div>
                <p className="label-sm text-muted">Updated</p>
                <p>{formatDate(apartment.updatedAt)}</p>
              </div>
            </div>
            <p className="body-sm text-muted">
              {apartment.unavailable ? "Currently unavailable" : "Available listing"}
            </p>
          </div>
        </section>

        <section ref={ratingRef} className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="title-md">My Rating</h3>
            <span className="body-sm text-muted">
              You rated this apartment {rating} out of 10
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 11 }).map((_, index) => (
              <button
                key={index}
                type="button"
                className={`rounded-2xl px-3 py-3 text-center font-semibold ${
                  rating === index
                    ? "bg-[var(--color-accent)] text-white"
                    : "bg-[var(--color-soft)] text-muted"
                }`}
                onClick={() => {
                  updateScore(apartment.id, index);
                  scrollToSection(ratingRef);
                }}
              >
                {index}
              </button>
            ))}
          </div>
        </section>

        <section ref={notesRef} className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="title-md">My Notes</h3>
            <button
              type="button"
              className="body-sm font-semibold text-accent"
              onClick={() => scrollToSection(notesRef)}
            >
              Edit
            </button>
          </div>
          <textarea
            key={apartment.id}
            className="w-full rounded-3xl border border-[var(--color-border)] bg-transparent p-4 body-md focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            rows={4}
            value={noteDraft}
            placeholder="Add tour impressions, concerns, follow ups..."
            onChange={(event) => setNoteDraft(event.target.value)}
            onBlur={() =>
              updateNotes(
                apartment.id,
                noteDraft.trim() ? noteDraft.trim() : null,
              )
            }
          />
        </section>

        <section ref={activitiesRef} className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="title-md">Activities Log</h3>
            <p className="body-sm text-muted">
              {activities.length || "No"} activities logged
            </p>
          </div>
          <div className="flex gap-2">
            {["Messaged", "Called", "Schedule Tour"].map((action) => (
              <button
                key={action}
                type="button"
                className="flex-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-soft)] px-3 py-2 body-sm font-semibold"
                onClick={() => scrollToSection(activitiesRef)}
              >
                {action}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 rounded-2xl border border-[var(--color-border)] bg-transparent px-4 py-3 body-md"
              placeholder="Add custom activity..."
              value={activityInput}
              onChange={(event) => setActivityInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleActivitySubmit();
                }
              }}
            />
            <button
              type="button"
              className="rounded-2xl bg-[var(--color-text)] px-4 py-3 body-md font-semibold text-white"
              onClick={handleActivitySubmit}
            >
              Add
            </button>
          </div>
          <ul className="space-y-2">
            {activities.map((activity, index) => (
              <li
                key={activity + index}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-soft)] px-4 py-2 body-md"
              >
                {activity}
              </li>
            ))}
          </ul>
        </section>

        <section ref={tagsRef} className="mt-6 space-y-4">
          <div>
            <h3 className="title-md">Quick Tags</h3>
            <p className="body-sm text-muted">
              Tap to highlight what you like or dislike.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <p className="label-sm text-positive">What I Like</p>
              <div className="flex flex-wrap gap-2">
                {positiveTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`pill border ${
                      selectedTags.includes(tag)
                        ? "border-[var(--color-positive)] bg-[var(--color-positive)]/30 text-[var(--color-text)]"
                        : "border-[var(--color-border)] bg-[var(--color-soft)] text-muted"
                    }`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label-sm text-accent">What I Don&apos;t Like</p>
              <div className="flex flex-wrap gap-2">
                {negativeTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`pill border ${
                      selectedTags.includes(tag)
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)]/20 text-accent"
                        : "border-[var(--color-border)] bg-[var(--color-soft)] text-muted"
                    }`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 space-y-3">
          <button
            type="button"
            className="w-full rounded-3xl bg-[var(--color-accent)] px-4 py-4 body-md font-semibold text-white shadow-lg"
          >
            Contact Agent
          </button>
          <button
            type="button"
            className="w-full rounded-3xl border border-[var(--color-border)] px-4 py-4 body-md font-semibold text-[var(--color-text)]"
          >
            View on Zillow
          </button>
          <button
            type="button"
            className="w-full rounded-3xl border border-[var(--color-accent)] px-4 py-4 body-md font-semibold text-[var(--color-accent)]"
          >
            Reject This Apartment
          </button>
        </section>
        <p className="body-sm text-center text-muted mt-3">
          Listed on {apartment.source}
        </p>
      </div>
    </div>
  );
}

