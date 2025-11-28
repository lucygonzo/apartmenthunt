import type { Metadata } from "next";
import "./globals.css";
import { AppFrame } from "@/components/layout/app-frame";
import { ModalProvider } from "@/components/ModalProvider";
import { FullScreenListingModal } from "@/components/FullScreenListingModal";

export const metadata: Metadata = {
  title: "AptScout",
  description:
    "Mobile-first apartment intake, scoring, and decision dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ModalProvider>
          <AppFrame>{children}</AppFrame>
          <FullScreenListingModal />
        </ModalProvider>
      </body>
    </html>
  );
}
