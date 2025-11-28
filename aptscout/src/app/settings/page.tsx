"use client";

import { useState } from "react";

const priorities = [
  { key: "price", label: "Price" },
  { key: "location", label: "Location" },
  { key: "size", label: "Size" },
  { key: "amenities", label: "Amenities" },
  { key: "availability", label: "Availability" },
];

export default function SettingsPage() {
  const [budget, setBudget] = useState([3000, 5200]);
  const [bedrooms, setBedrooms] = useState("2");
  const [autoRating, setAutoRating] = useState(true);

  return (
    <div className="flex flex-1 flex-col gap-6 pb-24">
      <header className="space-y-2">
        <p className="label-sm text-muted">Preferences</p>
        <h1 className="headline-lg">Auto-rating controls</h1>
        <p className="body-sm text-muted">
          Tune how AptScout prioritizes listings before you review them.
        </p>
      </header>

      <section className="paper-card space-y-4 px-5 py-5">
        <div>
          <p className="label-sm text-muted">Basics</p>
          <h2 className="title-md">Search defaults</h2>
        </div>
        <div className="space-y-3">
          <label className="label-sm text-muted">Monthly budget</label>
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--color-border)] px-4 py-3">
            <input
              type="number"
              value={budget[0]}
              onChange={(event) =>
                setBudget([Number(event.target.value), budget[1]])
              }
              className="w-full border-none bg-transparent body-md focus:outline-none"
            />
            <span className="body-md text-muted">to</span>
            <input
              type="number"
              value={budget[1]}
              onChange={(event) =>
                setBudget([budget[0], Number(event.target.value)])
              }
              className="w-full border-none bg-transparent body-md focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3">
          <label className="label-sm text-muted">Preferred bedrooms</label>
          <div className="grid grid-cols-5 gap-2">
            {["Studio", "1", "2", "3", "4+"].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setBedrooms(label)}
                className={`rounded-2xl px-3 py-2 body-sm font-semibold ${
                  bedrooms === label
                    ? "bg-[var(--color-text)] text-[var(--color-card)]"
                    : "border border-[var(--color-border)] text-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="paper-card space-y-4 px-5 py-5">
        <div>
          <p className="label-sm text-muted">Priorities</p>
          <h2 className="title-md">What matters most?</h2>
        </div>
        <div className="space-y-4">
          {priorities.map((priority) => (
            <div key={priority.key}>
              <div className="flex items-center justify-between">
                <p className="body-md font-semibold">{priority.label}</p>
                <span className="body-sm text-muted">7 / 10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                defaultValue={7}
                className="w-full accent-[var(--color-accent)]"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="paper-card space-y-4 px-5 py-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="label-sm text-muted">Auto-rating</p>
            <h2 className="title-md">Automation rules</h2>
          </div>
          <button
            type="button"
            onClick={() => setAutoRating((value) => !value)}
            className={`rounded-full px-4 py-2 body-sm font-semibold ${
              autoRating
                ? "bg-[var(--color-positive)] text-[var(--color-text)]"
                : "border border-[var(--color-border)] text-muted"
            }`}
          >
            {autoRating ? "Enabled" : "Disabled"}
          </button>
        </div>
        <p className="body-sm text-muted">
          Apartments within your price band, neighborhood list, and target walk
          score automatically rise to the top of Intake.
        </p>
        <div className="grid gap-3 rounded-2xl bg-[var(--color-soft)] p-4">
          <div>
            <p className="label-sm text-muted">Price impact</p>
            <p className="body-md">2× weight</p>
          </div>
          <div>
            <p className="label-sm text-muted">Location impact</p>
            <p className="body-md">2.5× weight</p>
          </div>
          <div>
            <p className="label-sm text-muted">Size impact</p>
            <p className="body-md">1× weight</p>
          </div>
        </div>
        <button
          type="button"
          className="w-full rounded-3xl bg-[var(--color-text)] px-4 py-4 body-md font-semibold text-[var(--color-card)]"
        >
          Save preferences
        </button>
      </section>
    </div>
  );
}

