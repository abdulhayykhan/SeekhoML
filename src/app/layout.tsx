import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

import { Analytics } from "@vercel/analytics/next";

import { MotionProvider } from "@/components/MotionProvider";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Launch metadata, Phase 7 Step 7.1: canonical base, share cards,
// and search fields all read the shared site constants, so a shared
// link shows the same name, line, and image everywhere.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SeekhoML, learn core machine learning by doing",
    template: "%s | SeekhoML",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "machine learning",
    "interactive learning",
    "linear regression",
    "logistic regression",
    "decision tree",
    "knn",
    "k-means",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "SeekhoML, learn core machine learning by doing",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "SeekhoML, see it, play with it, train it yourself",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SeekhoML, learn core machine learning by doing",
    description: SITE_DESCRIPTION,
    images: ["/og-image.svg"],
  },
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.svg",
  },
};

// Phone width rendering, Phase 1 Step 1.6: the page lays out at the
// device width instead of a scaled desktop width, so tap targets and
// the responsive lab components size to the phone screen.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>{children}</MotionProvider>
        {/* Vercel Web Analytics, Phase 7 Step 7.2. Page views only,
            no custom events. Collection starts once analytics is
            enabled for the project in the Vercel dashboard. */}
        <Analytics />
      </body>
    </html>
  );
}
