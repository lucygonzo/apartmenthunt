import Link from "next/link";
import { mockApartments } from "@/lib/apartments";
import { formatCurrency } from "@/lib/format";

const today = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());

const tours = [
  { id: "apt-317", title: "Hayes Valley Loft", time: "Today • 2:00 PM" },
  { id: "apt-203", title: "Lily Apartments", time: "Tomorrow • 10:30 AM" },
  { id: "apt-101", title: "Victorian on Grove", time: "Thu • 4:00 PM" },
];

const todos = [
  { id: "todo-1", label: "Submit rental application", detail: "Lily Apartments" },
  { id: "todo-2", label: "Contact landlord about pet policy", detail: "Victorian on Grove" },
  { id: "todo-3", label: "Confirm parking rates", detail: "Hayes Valley Loft" },
];

export default function Home() {
  const newCount = mockApartments.filter((apt) => apt.status === "new").length;
  const interestedCount = mockApartments.filter(
    (apt) => apt.status === "interested",
  ).length;

  const updates = mockApartments
    .filter((apt) => typeof apt.previousPrice === "number")
    .slice(0, 3);

  return (
    <div className="flex flex-1 flex-col gap-6 pb-20">
      <header className="space-y-2">
        <p className="label-sm text-muted">Daily Digest</p>
        <h1 className="headline-xl">Automated scout briefing</h1>
        <p className="body-md text-muted">{today}</p>
      </header>

      <section className="paper-card space-y-4 px-5 py-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="body-sm text-muted">New matches</p>
            <p className="headline-xl">{newCount}</p>
          </div>
          <Link
            href="/intake"
            className="rounded-full bg-[var(--color-text)] px-5 py-3 text-white body-md font-semibold"
          >
            Review apartments →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[var(--color-soft)] p-4">
          <div>
            <p className="label-sm text-muted">Interested</p>
            <p className="headline-lg">{interestedCount}</p>
          </div>
          <div>
            <p className="label-sm text-muted">Saved total</p>
            <p className="headline-lg">{mockApartments.length}</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <p className="label-sm text-muted">Upcoming</p>
          <h2 className="headline-lg">Tours & tasks</h2>
        </div>
        <div className="space-y-3">
          <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
            <p className="label-sm text-muted mb-2">Tours</p>
            <div className="space-y-3">
              {tours.map((tour) => (
                <div key={tour.id} className="flex items-center justify-between rounded-2xl bg-[var(--color-soft)] px-4 py-3">
                  <div>
                    <p className="title-md">{tour.title}</p>
                    <p className="body-sm text-muted">{tour.time}</p>
                  </div>
                  <span className="pill bg-white text-muted border border-[var(--color-border)]">
                    In-person
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
            <p className="label-sm text-muted mb-2">To-do</p>
            <div className="space-y-3">
              {todos.map((todo) => (
                <div key={todo.id} className="flex items-center justify-between">
                  <div>
                    <p className="body-md font-semibold">{todo.label}</p>
                    <p className="body-sm text-muted">{todo.detail}</p>
                  </div>
                  <button
                    type="button"
                    className="rounded-full border border-[var(--color-border)] px-3 py-1 body-sm text-muted"
                  >
                    Mark done
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3 pb-16">
        <div>
          <p className="label-sm text-muted">Alerts</p>
          <h2 className="headline-lg">Recent updates</h2>
        </div>
        <div className="space-y-3">
          {updates.map((apt) => (
            <div
              key={apt.id}
              className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-soft)] px-4 py-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="title-md">{apt.address}</p>
                  <p className="body-sm text-muted">{apt.neighborhood}</p>
                </div>
                <span className="pill bg-[var(--color-card)] text-accent border border-[var(--color-border)]">
                  Price change
                </span>
              </div>
              <p className="body-md text-muted mt-2">
                {formatCurrency(apt.previousPrice ?? apt.price)} →{" "}
                <span className="text-accent">{formatCurrency(apt.price)}</span>
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
