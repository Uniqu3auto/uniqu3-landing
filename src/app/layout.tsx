import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";

import { VisitLogger } from "@/components/VisitLogger";
import { AuthProvider } from "@/lib/auth";

import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "UNIQU3 — Mobile Mechanics",
  description: "UNIQU3 connects vehicle owners with professional mobile mechanics who come to you.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>
        <AuthProvider>
          <VisitLogger />
          {children}
        </AuthProvider>
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          strategy="afterInteractive"
          data-cf-beacon='{"token":"a08e75ddd0734c47a3eaacec289bb0da"}'
        />
      </body>
    </html>
  );
}
