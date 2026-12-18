import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Allinclusive — Build your trip",
  description: "Compose flights, hotels, activities, transfers and travel insurance into one travel package."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}