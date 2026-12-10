import type { Metadata } from "next";
import { AccountActivationGate } from "@/components/account-activation-gate";
import { LanguageProvider } from "@/components/language-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
import "./introducer/introducer.css";
import "./reviewer-assignment.css";
import "./workspace-navigation.css";
import "@/components/language-selector.css";

export const metadata: Metadata = {
  title: "PFOS | Project Finance Operating System — KCCSPI",
  description: "Project readiness and capital introductions for Indonesia. An independent facilitation platform by KCC Strategic Partners Indonesia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><LanguageProvider><AccountActivationGate>{children}</AccountActivationGate><Toaster richColors /></LanguageProvider></body>
    </html>
  );
}
