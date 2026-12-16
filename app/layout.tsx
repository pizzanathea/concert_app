import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Z FEST 2026",
  description: "Official Z FEST music festival — lineup, schedule, articles, and tickets.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-[#0a0500] font-sans text-white antialiased">
        {children}
      </body>
    </html>
  );
}
