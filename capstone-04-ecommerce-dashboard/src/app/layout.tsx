import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Store Overview — Orders Admin",
  description:
    "E-Commerce sales and order management dashboard backed by Google Sheets.",
  icons: {
    icon: "/icon.svg",
  },
};

// Prevent flash of incorrect theme mode or preset before hydration
const themeInitScript = `
(function() {
  try {
    var mode = localStorage.getItem('cartpulse-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (mode === 'dark' || (!mode && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    var preset = localStorage.getItem('cartpulse-preset');
    if (preset && preset !== 'default') {
      document.documentElement.setAttribute('data-theme-preset', preset);
    } else {
      document.documentElement.removeAttribute('data-theme-preset');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  );
}
