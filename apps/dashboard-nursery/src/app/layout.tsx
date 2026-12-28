import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dashboard Nursery | WIP & HPP Nursery Bibit",
  description:
    "Monitoring biaya media tanam, pemupukan, irigasi, dan rawat pembibitan di area nursery (WIP) serta perhitungan harga pokok bibit siap tanam (HPP).",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased min-h-screen bg-[#F7F9F7] text-[#17231B]">
        {children}
      </body>
    </html>
  );
}
