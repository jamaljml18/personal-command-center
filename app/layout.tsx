import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Personal Command Center",
  description:
    "Pelacak Keuangan Pribadi, Daily Activity Tracker, dan Radar Tren Dunia dalam satu dashboard modern.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="font-sans text-slate-800 antialiased selection:bg-blue-200/70 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
