import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import OfflineBar from "@/components/OfflineBar";
import RegisterSW from "@/components/RegisterSW";
import { SessionProvider } from "@/components/Session";
import { pageSetup } from "@/lib/page-setup";
import "./globals.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" });
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Test to Campus: Pakistan's entry tests in one place", template: "%s | Test to Campus" },
  description: "MDCAT, ECAT, NUST NET, FAST and more: test dates, practice quizzes, mock tests, prep material and a merit calculator.",
  openGraph: { type: "website", siteName: "Test to Campus", images: ["/images/social.png"] },
  icons: { icon: "/images/favicon.svg", apple: "/images/favicon.png" },
  appleWebApp: { capable: true, title: "Test to Campus", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0F766E" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(${pageSetup.toString()})()` }} />
      </head>
      <body className={font.className}>
        <a className="skip" href="#main">Skip to content</a>
        <SessionProvider>
          <Header />
          <OfflineBar />
          <main id="main">{children}</main>
        </SessionProvider>
        <Footer />
        <RegisterSW />
      </body>
    </html>
  );
}
