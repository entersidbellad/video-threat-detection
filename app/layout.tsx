import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Video Threat Detection System",
  description: "AI-powered security monitoring and threat detection",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
