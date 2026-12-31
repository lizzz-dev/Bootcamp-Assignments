import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daily Brew — Coffee Shop Assistant",
  description:
    "Customer assistant chatbot for Daily Brew demonstrating System Prompt vs User Prompt in Next.js.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 font-sans text-stone-900 antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
