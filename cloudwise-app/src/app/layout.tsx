import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "CloudWise — Cloud Service Model & Cost Advisor",
  description:
    "Recommend cloud service & deployment models, compare monthly ABES Cloud costs, and simulate 24-hour elastic scaling.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
        <footer className="no-print border-t border-slate-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              <strong className="text-slate-700">CloudWise</strong> · Cloud
              Hackathon 2026 (Problem 2 · 25VA302) · Simulated ABES Cloud rate
              card (no real billing).
            </p>
            <div className="flex items-center gap-4">
              <a
                href="/architecture-diagram.svg"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:underline font-medium"
              >
                Architecture Diagram
              </a>
              <a
                href="/api/health"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:underline font-medium"
              >
                /api/health
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
