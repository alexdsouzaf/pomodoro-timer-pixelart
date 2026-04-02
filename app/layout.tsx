/**
 * app/layout.tsx  —  Layout raiz da aplicação
 *
 * No Next.js App Router, o arquivo "layout.tsx" em app/ é o wrapper
 * que envolve TODAS as páginas. É renderizado apenas uma vez no servidor
 * e não é re-montado ao navegar entre páginas — ideal para carregar fontes,
 * definir metadados globais e configurar o <html> e <body>.
 *
 * Hierarquia: layout.tsx → page.tsx → componentes da página
 */

import type { Metadata } from "next";
import "./globals.css";

/**
 * Metadados da aplicação.
 * O Next.js injeta automaticamente <title> e <meta name="description">
 * no <head> de cada página com base neste objeto, otimizando o SEO.
 */
export const metadata: Metadata = {
  title: "Pomodoro Pixel Timer",
  description: "Um timer pomodoro com visual pixel art para aumentar sua produtividade.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode; // representa o conteúdo de cada página filha
}>) {
  return (
    // lang="pt-BR" é importante para acessibilidade (leitores de tela)
    // e para o navegador saber o idioma do conteúdo
    <html lang="pt-BR" className="h-full">
      <head>
        {/*
          Carregamento da fonte "Pixelify Sans" (pixel art com suporte a
          caracteres latinos estendidos, incluindo acentuação do português)
          via Google Fonts.

          A sequência de três <link> é a forma otimizada recomendada pelo Google:

          1. rel="preconnect" com fonts.googleapis.com
             Abre a conexão TCP/TLS com o servidor de fontes antecipadamente,
             reduzindo a latência quando o browser finalmente solicitar a fonte.

          2. rel="preconnect" com fonts.gstatic.com + crossOrigin="anonymous"
             O arquivo da fonte em si vem de um domínio diferente (gstatic.com).
             crossOrigin="anonymous" é obrigatório para preconnect com CORS.

          3. rel="stylesheet" — carrega o CSS que define @font-face com a URL
             do arquivo .woff2, fazendo o download da fonte.
        */}
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      {/*
        Classes Tailwind no <body>:
        - min-h-full  → garante altura mínima total da viewport
        - flex flex-col → empilha header/main/footer verticalmente
        - bg-[#1a1a2e] → cor de fundo escura (tema pixel art)
        - text-[#e0e0e0] → cor de texto padrão clara
      */}
      <body className="min-h-full flex flex-col bg-[#1a1a2e] text-[#e0e0e0]">
        {/* children é substituído pelo conteúdo de app/page.tsx */}
        {children}
      </body>
    </html>
  );
}
