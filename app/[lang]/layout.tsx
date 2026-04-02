import type { Metadata } from "next";
import "@/app/globals.css";
import { getDictionary, hasLocale, locales } from "./dictionaries";
import LanguageSwitcher from "@/components/LanguageSwitcher";

/** Generate static route segments for each supported locale. */
export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

/** Generate locale-aware SEO metadata. */
export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const dict = hasLocale(lang) ? await getDictionary(lang) : await getDictionary("pt");
  const baseUrl = "https://pomodoro-pixel.vercel.app";

  return {
    title: dict.metadata.title,
    description: dict.metadata.description,
    alternates: {
      canonical: `${baseUrl}/${lang}`,
      languages: {
        en: `${baseUrl}/en`,
        "pt-BR": `${baseUrl}/pt`,
      },
    },
    openGraph: {
      title: dict.metadata.title,
      description: dict.metadata.description,
      url: `${baseUrl}/${lang}`,
      siteName: "Pomodoro Pixel Timer",
      locale: dict.metadata.ogLocale,
      type: "website",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const resolvedLang = hasLocale(lang) ? lang : "pt";
  const dict = await getDictionary(resolvedLang);

  return (
    <html lang={resolvedLang === "pt" ? "pt-BR" : "en"} className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#1a1a2e] text-[#e0e0e0]">
        <div className="flex justify-end px-4 pt-2">
          <LanguageSwitcher currentLang={resolvedLang} label={dict.langSwitcher.label} />
        </div>
        {children}
      </body>
    </html>
  );
}
