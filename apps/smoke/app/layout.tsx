import type { ReactNode } from "react";
import { IodisFonts } from "@/components/iodis-fonts";
import "./globals.css";

export const metadata = { title: "iodisUI smoke" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bg" data-brand="iodis" data-density="default" data-mode="light">
      <head>
        <IodisFonts />
      </head>
      <body>{children}</body>
    </html>
  );
}
