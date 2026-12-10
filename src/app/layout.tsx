import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReviewMock Studio — E-Commerce UI & AI Review Generator",
  description:
    "Create customizable marketplace product pages and AI-generated customer reviews aligned with your video script for screen recording and PNG export.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-amber-200 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
