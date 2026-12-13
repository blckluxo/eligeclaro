import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CompareProvider } from "@/components/compare-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "EligeClaro | Datos reales de educación superior en Chile (SIES)",
    template: "%s | EligeClaro",
  },
  description:
    "Explora, compara y analiza aranceles, acreditación, empleabilidad, ingresos reales y duración de carreras en Chile con datos oficiales del SIES.",
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: "EligeClaro",
    title: "EligeClaro | Datos reales de educación superior en Chile (SIES)",
    description:
      "Compara aranceles, acreditación, empleabilidad, ingresos reales y duración de carreras en Chile con datos oficiales del SIES.",
  },
  twitter: {
    card: "summary_large_image",
    title: "EligeClaro | Datos reales de educación superior en Chile (SIES)",
    description:
      "Compara aranceles, acreditación, empleabilidad, ingresos reales y duración de carreras en Chile con datos oficiales del SIES.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-CL"
      className={`${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413]">
        <CompareProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </CompareProvider>
      </body>
    </html>
  );
}
