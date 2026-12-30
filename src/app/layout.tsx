import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { type ReactNode, Suspense } from "react";
import { Toaster } from "sonner";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { Header } from "@/components/header";
import "./globals.css";

const onest = Onest({ subsets: ["latin"], variable: "--font-onest" });

export const metadata: Metadata = {
  title: { default: "LendLoop", template: "%s | LendLoop" },
  description: "Borrow what you need. Lend what you don’t.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={onest.variable}>
      <body>
        <ClerkProvider afterSignOutUrl="/">
          <ConvexClientProvider>
            <div className="min-h-dvh">
              <a
                className="absolute -left-[999px] z-9 bg-white p-3 focus:top-2 focus:left-2"
                href="#main"
              >
                Skip to content
              </a>
              <Suspense fallback={<div className="border-b border-line" />}>
                <Header />
              </Suspense>
              <main
                id="main"
                tabIndex={-1}
                className="min-h-[70vh] pt-5.5 pb-27.5 md:pt-7 md:pb-20"
              >
                <div className="mx-auto max-w-300 px-4 md:px-5">{children}</div>
              </main>
            </div>
            {/* Good news only. Errors stay beside the thing that failed. */}
            <Toaster theme="light" position="top-center" />
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
