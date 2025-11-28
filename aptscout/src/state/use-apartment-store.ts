import { create } from "zustand";
import type { Apartment, ApartmentStatus } from "@/types/apartment";
import { updateApartment as updateApartmentInDb } from "@/lib/apartment-service";

type ReviewDecision = Extract<ApartmentStatus, "interested" | "rejected">;

type ApartmentStore = {
  apartments: Apartment[];
  intakeQueue: string[];
  intakeIndex: number;
  hydrate: (apartments: Apartment[]) => void;
  reviewCurrent: (decision: ReviewDecision) => void;
  updateScore: (id: string, score: number) => void;
  updateNotes: (id: string, notes: string | null) => void;
  setStatus: (id: string, status: ApartmentStatus) => void;
};

const updateApartmentList = (
  apartments: Apartment[],
  id: string,
  update: Partial<Apartment>,
) =>
  apartments.map((apartment) =>
    apartment.id === id ? { ...apartment, ...update } : apartment,
  );

export const useApartmentStore = create<ApartmentStore>((set) => ({
  apartments: [],
  intakeQueue: [],
  intakeIndex: 0,
  hydrate: (apartments) =>
    set(() => ({
      apartments,
      intakeQueue: apartments
        .filter((apartment) => apartment.status === "new")
        .map((apartment) => apartment.id),
      intakeIndex: 0,
    })),
  reviewCurrent: async (decision) => {
    const state = useApartmentStore.getState();
    const currentId = state.intakeQueue[state.intakeIndex];
    if (!currentId) {
      return;
    }

    const now = new Date().toISOString();
    const updated = updateApartmentList(state.apartments, currentId, {
      status: decision,
      updatedAt: now,
    });

    // Optimistic update
    set({
      ...state,
      apartments: updated,
      intakeIndex: Math.min(state.intakeIndex + 1, state.intakeQueue.length),
    });

    // Sync to Supabase
    await updateApartmentInDb(currentId, { status: decision });
  },
  updateScore: async (id, score) => {
    const state = useApartmentStore.getState();
    const updated = updateApartmentList(state.apartments, id, {
      score,
      updatedAt: new Date().toISOString(),
    });

    // Optimistic update
    set({ apartments: updated });

    // Sync to Supabase
    await updateApartmentInDb(id, { score });
  },
  updateNotes: async (id, notes) => {
    const state = useApartmentStore.getState();
    const updated = updateApartmentList(state.apartments, id, {
      notes,
      updatedAt: new Date().toISOString(),
    });

    // Optimistic update
    set({ apartments: updated });

    // Sync to Supabase
    await updateApartmentInDb(id, { notes });
  },
  setStatus: async (id, status) => {
    const state = useApartmentStore.getState();
    const updated = updateApartmentList(state.apartments, id, {
      status,
      updatedAt: new Date().toISOString(),
    });

    // Optimistic update
    set({ apartments: updated });

    // Sync to Supabase
    await updateApartmentInDb(id, { status });
  },
}));

