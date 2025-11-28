import { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";

export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="app-surface min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-28 pt-6 sm:max-w-lg">
        {children}
      </div>
      <BottomNav />
    </div>
  );
}

