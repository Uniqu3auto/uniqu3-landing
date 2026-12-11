import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import Script from "next/script";

import { VisitLogger } from "@/components/VisitLogger";
import { AuthProvider } from "@/lib/auth";

import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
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
    <html lang="en" className={outfit.variable}>
      <body className={`${outfit.className} antialiased`}>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{localStorage.removeItem('uniqu3.lang')}catch(e){}try{var h=location.hostname;var x='googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';document.cookie=x;document.cookie=x+'; domain=.'+h;var p=h.split('.');if(p.length>2){document.cookie=x+'; domain=.'+p.slice(-2).join('.')}}catch(e){}})();",
          }}
        />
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
