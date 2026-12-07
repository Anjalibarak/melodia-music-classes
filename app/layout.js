import "./globals.css";
import Link from "next/link";
import { Inter } from "next/font/google";
import Navbar from "@/components/Navbar";
import AuthGate from "@/components/AuthGate";
import { StoreProvider } from "@/components/StoreProvider";

// next/font downloads and self-hosts Inter automatically without blocking CSS @import requests.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

// Default Next.js metadata applied across all pages (and combined with teacher generateMetadata).
export const metadata = {
  title: {
    default: "Melodia — Music Class Booking",
    template: "%s | Melodia",
  },
  description:
    "Book instrument learning sessions with expert teachers. Batch booking, attendance tracking and payments in one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.className}>
        <StoreProvider>
          <Navbar />
          <main><AuthGate>{children}</AuthGate></main>
          <footer className="footer">
            <div className="container footer-inner">
              <div>
                <div className="brand"><span className="brand-mark">♪</span><span>Melodia</span></div>
                <p className="muted">Learn the instrument you love, with teachers who care.</p>
              </div>
              <div className="footer-links">
                <Link href="/teachers">Teachers</Link>
                <Link href="/batches">Batches</Link>
                <Link href="/attendance">Attendance</Link>
                <Link href="/dashboard">Payments</Link>
              </div>
            </div>
            <div className="container footer-copy">© 2026 Melodia Music Academy.</div>
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
