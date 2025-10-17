// app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Planning Pal",
  description: "Your schedule planning pal!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen relative text-slate-900`}
      >
        {/* site background only */}
        <div className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-slate-800 via-[#4B0082] to-[#2E003E]" />
        {children}
      </body>
    </html>
  );
}
