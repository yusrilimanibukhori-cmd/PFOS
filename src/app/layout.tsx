import type { Metadata } from "next";
import "./globals.css";
import "./introducer/introducer.css";
import "./reviewer-assignment.css";
import "./workspace-navigation.css";

export const metadata: Metadata = {
  title: "PFOS | Project Finance Operating System — KCCSPI",
  description: "Project readiness and capital introductions for Indonesia. An independent facilitation platform by KCC Strategic Partners Indonesia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
