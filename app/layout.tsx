import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Allinclusive — Your complete trip, in one package",
  description: "Build and book a complete travel package: flights, hotels, travel insurance, airport transfers and experiences.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
