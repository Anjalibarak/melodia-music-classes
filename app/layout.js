import "./globals.css";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import AuthGate from "@/components/AuthGate";
import { StoreProvider } from "@/components/StoreProvider";

export const metadata = {
  title: "Melodia — Music Class Booking",
  description: "Book instrument learning sessions with expert teachers. Batch booking, attendance tracking and payments in one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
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
