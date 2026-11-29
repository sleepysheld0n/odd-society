import type { Metadata } from "next";
import { Pixelify_Sans, Archivo, JetBrains_Mono } from "next/font/google";
import Header from "@/components/Header";
import CityBackdrop from "@/components/CityBackdrop";
import "./globals.css";

const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel-src" });
const body = Archivo({ subsets: ["latin"], variable: "--font-body-src" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-src" });

export const metadata: Metadata = {
  title: "ODD SOCIETY®",
  description: "An organisation for the unnecessarily curious.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <CityBackdrop />
        <Header />
        <main className="mx-auto max-w-[1400px] p-4 lg:p-6">{children}</main>
      </body>
    </html>
  );
}
