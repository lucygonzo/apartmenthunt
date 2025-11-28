"use client";

import { ReactNode, useCallback, useMemo, useState } from "react";
import { ModalContext } from "@/context/ModalContext";

export function ModalProvider({ children }: { children: ReactNode }) {
  const [listingId, setListingId] = useState<string | null>(null);

  const openModal = useCallback((id: string) => {
    setListingId(id);
  }, []);

  const closeModal = useCallback(() => {
    setListingId(null);
  }, []);

  const value = useMemo(
    () => ({
      listingId,
      isOpen: Boolean(listingId),
      openModal,
      closeModal,
    }),
    [listingId, openModal, closeModal],
  );

  return (
    <ModalContext.Provider value={value}>{children}</ModalContext.Provider>
  );
}

