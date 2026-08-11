import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

// ──────────────────────────────────────────────────────────────────────────────
// WEB FONTS SETUP
// ──────────────────────────────────────────────────────────────────────────────

// Inter for readable body text and secondary labels
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Playfair Display for premium typography headers and title cards
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

// SEO & Metadata Configuration
export const metadata: Metadata = {
  title: "AI Resume Builder — Build Professional Resumes with AI",
  description:
    "Create ATS-optimized, professional resumes with AI-powered suggestions, real-time preview, and instant export to PDF, DOCX, and more.",
};

// ──────────────────────────────────────────────────────────────────────────────
// ROOT LAYOUT WRAPPER
// ──────────────────────────────────────────────────────────────────────────────
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
