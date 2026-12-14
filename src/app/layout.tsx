import type { Metadata } from "next";
import { FirebaseAuthProvider } from "@/components/Auth/FirebaseAuthContext";
import "./globals.css";
import "./views.css";
import AppShell from "./AppShell";

import "@/components/Navbar/Navbar.css";
import "@/components/Modals/Modals.css";

export const metadata: Metadata = {
  title: "CodeMechanic - Zero-Setup 2D Game Creation Sandbox",
  description:
    "Design custom pixel-art sprites, define hitbox masks, configure physics and economy parameters, and instantly playtest and share your creations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <FirebaseAuthProvider>
          <AppShell>{children}</AppShell>
        </FirebaseAuthProvider>
      </body>
    </html>
  );
}
