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
            <div className="site">
              <a className="skip" href="#main">
                Skip to content
              </a>
              <Suspense fallback={<div className="top" />}>
                <Header />
              </Suspense>
              <main id="main" tabIndex={-1}>
                <div className="wrap">{children}</div>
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
