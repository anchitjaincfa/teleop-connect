import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Teleop Connect — Interactive product concept",
  description:
    "An interactive product concept for coordinating remote-operator coverage. This is a sample scenario for demonstration only, not a live service.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" style={{ colorScheme: "light" }}>
      <body className="bg-canvas text-ink tc-body antialiased">
        {children}
      </body>
    </html>
  );
}