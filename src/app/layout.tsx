import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { ChatWidget } from "@/components/ChatWidget";
import { getCurrentUserAndProfile } from "@/lib/auth";

const cormorant = localFont({
  src: "./fonts/cormorant-garamond-latin.woff2",
  weight: "400 700",
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  weight: "400 700",
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Glowmarket — Botanical Skincare & Agentic Commerce",
  description:
    "Calm, clinical-botanical skincare formulated for daily radiance. Shop cleansers, serums, moisturizers, and SPF with our OpenRouter-powered AI skincare concierge.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, profile } = await getCurrentUserAndProfile();

  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col bg-cream text-ink font-sans antialiased">
        <CartProvider>
          <Header userEmail={user?.email ?? null} profile={profile} />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <Footer />
          <ChatWidget />
        </CartProvider>
      </body>
    </html>
  );
}
