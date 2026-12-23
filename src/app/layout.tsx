import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Mini Board", template: "%s · Mini Board" },
  description: "A practice build for Clone Hackathon. Not affiliated with Linear.",
};

export const viewport: Viewport = {
  // The page shrinks when the phone keyboard opens, so it cannot cover the form.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdfdfb" },
    { media: "(prefers-color-scheme: dark)", color: "#181a18" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="h-full text-sm">{children}</body>
    </html>
  );
}
