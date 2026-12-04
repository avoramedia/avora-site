import type { Metadata } from "next";
import { Inter, Archivo } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Cursor } from "@/components/motion/Cursor";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const display = Archivo({ variable: "--font-display", weight: ["800", "900"], style: ["normal", "italic"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Avora Media | Visuals that convert",
  description: "Cinematic house tours, social reels and monthly content plans for agents and businesses in Maryland. Book online and get every file in your private client portal.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} antialiased`}>
      <body className="min-h-screen font-sans">
        <SmoothScroll />
        <Cursor />
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
