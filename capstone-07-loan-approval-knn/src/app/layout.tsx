import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Loan Approval Prediction — KNN Classifier",
  description:
    "Real-time loan approval prediction powered by FastAPI and a tuned scikit-learn K-Nearest Neighbors model.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 font-sans text-neutral-900 antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
