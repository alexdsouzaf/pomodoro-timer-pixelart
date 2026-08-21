/**
 * app/[lang]/layout.tsx  —  Layout raiz localizado
 *
 * Por que este arquivo substitui o antigo app/layout.tsx?
 *   A pasta [lang] é um segmento de rota dinâmico do Next.js App Router.
 *   Ao mover o layout para app/[lang]/layout.tsx, TODAS as páginas dentro
 *   de [lang] recebem automaticamente o parâmetro `lang` (ex.: "pt" ou "en").
 *   Isso permite definir o idioma correto no <html lang="...">, carregar o
 *   dicionário certo e gerar metadados SEO localizados — tudo no servidor,
 *   antes de qualquer renderização no cliente.
 *
 * Hierarquia de renderização:
 *   middleware.ts → app/[lang]/layout.tsx → app/[lang]/page.tsx → componentes
 *
 * Funções exportadas:
 *   generateStaticParams  → pré-gera as rotas /pt e /en em build time (SSG)
 *   generateMetadata      → produz <title>, <meta>, canonical, hreflang e OG
 *   LocaleLayout          → renderiza <html>, <body> e o seletor de idioma
 */
import type { Metadata } from "next";
import "@/app/globals.css";
import { getDictionary, hasLocale, locales } from "./dictionaries";
import LanguageSwitcher from "@/components/LanguageSwitcher";

/**
 * generateStaticParams  —  Pré-renderização estática (SSG) de todas as rotas.
 *
 * O Next.js chama esta função em build time para saber quais valores de `lang`
 * existem. Para cada valor retornado, ele gera uma página HTML estática.
 * Resultado: /pt e /en são servidos como arquivos estáticos ultra-rápidos,
 * sem necessitar de um servidor Node.js para renderizar a cada visita.
 */
export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

/**
 * generateMetadata  —  Metadados SEO dinâmicos e localizados.
 *
 * O Next.js injeta automaticamente no <head> de cada página os valores
 * retornados aqui. Ao receber `params.lang`, geramos metadados específicos
 * para cada idioma, o que é essencial para:
 *
 *   <title> e <meta name="description">
 *     Exibidos nos resultados de busca (SERP). Textos em pt-BR para usuários
 *     brasileiros e em inglês para demais — melhorando a taxa de clique (CTR).
 *
 *   alternates.canonical
 *     Indica ao Google a URL "oficial" de cada página, evitando que /pt e /en
 *     sejam tratadas como conteúdo duplicado.
 *
 *   alternates.languages (hreflang)
 *     Diz ao Google: "para usuários de língua inglesa, use /en; para
 *     português, use /pt". Isso evita que o site apareça no resultado
 *     errado (ex.: inglês para brasileiros).
 *
 *   openGraph
 *     Controla como o link aparece ao ser compartilhado em redes sociais
 *     (WhatsApp, Twitter, LinkedIn). og:locale indica o idioma do conteúdo.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  // Fallback seguro: se o locale for inválido, usa o dicionário padrão (pt)
  const dict = hasLocale(lang) ? await getDictionary(lang) : await getDictionary("pt");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://pomodoro-pixel.workers.dev";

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
      // ogLocale segue o formato IETF BCP 47 com underscore: "pt_BR" ou "en_US"
      locale: dict.metadata.ogLocale,
      type: "website",
    },
  };
}

/**
 * LocaleLayout  —  Componente de layout raiz localizado.
 *
 * Recebe `params.lang` do roteador dinâmico [lang] e usa para:
 *   1. Definir o atributo `lang` do <html> (importante para leitores de tela
 *      e para que o navegador ofereça tradução automática corretamente)
 *   2. Carregar o dicionário correto e passar o label do seletor de idioma
 *
 * Este componente é um React Server Component (sem "use client"), portanto
 * toda a lógica de carregamento do dicionário acontece no servidor —
 * nenhum JSON de tradução é enviado ao navegador desnecessariamente.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  // hasLocale garante que lang seja do tipo Locale; se não for válido, usa "pt"
  const resolvedLang = hasLocale(lang) ? lang : "pt";
  // Carrega o dicionário do locale atual para passar o label ao LanguageSwitcher
  const dict = await getDictionary(resolvedLang);

  return (
    // lang="pt-BR" ou lang="en" — informa ao navegador o idioma do conteúdo
    <html lang={resolvedLang === "pt" ? "pt-BR" : "en"} className="h-full">
      <head>
        {/*
          Carregamento otimizado da fonte "Jersey 10" (Google Fonts).
          preconnect abre a conexão TCP/TLS antecipadamente, reduzindo a
          latência quando o navegador solicitar o arquivo da fonte.
          crossOrigin="anonymous" é obrigatório para CORS no domínio gstatic.com.
        */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Jersey+10:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#1a1a2e] text-[#e0e0e0]">
        {/* Botão de troca de idioma — alinhado à direita no topo da página */}
        <div className="flex justify-end px-4 pt-2">
          {/*
            LanguageSwitcher é um Client Component ("use client") porque usa
            useRouter e usePathname para navegar entre locales no cliente.
            O label (ex.: "EN" ou "PT") vem do dicionário do servidor.
          */}
          <LanguageSwitcher currentLang={resolvedLang} label={dict.langSwitcher.label} />
        </div>
        {/* children é substituído pelo conteúdo de app/[lang]/page.tsx */}
        {children}
      </body>
    </html>
  );
}
