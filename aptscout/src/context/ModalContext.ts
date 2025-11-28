import { createContext, useContext } from "react";

type ModalContextValue = {
  listingId: string | null;
  isOpen: boolean;
  openModal: (listingId: string) => void;
  closeModal: () => void;
};

export const ModalContext = createContext<ModalContextValue | undefined>(
  undefined,
);

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
}

