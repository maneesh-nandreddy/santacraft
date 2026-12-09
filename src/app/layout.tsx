import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import { RegisterServiceWorker } from "@/components/register-sw";
import "./globals.css";

const geist = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "SantaCraft – personalised Secret Santa gifts", template: "%s · SantaCraft" },
  description: "Tell us 3 things about your colleague. We craft a gift that feels like you picked it yourself.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "SantaCraft", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }, { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    title: "SantaCraft – personalised Secret Santa gifts",
    description: "Tell us 3 things about your colleague. We craft a gift that feels like you picked it yourself.",
    images: [{ url: "/og/og-image.png", width: 1200, height: 630, alt: "SantaCraft" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/og/og-image.png"] },
};
export const viewport: Viewport = { themeColor: "#b3261e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <RegisterServiceWorker />
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
