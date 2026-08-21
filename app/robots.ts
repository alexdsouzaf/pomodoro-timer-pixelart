/**
 * app/robots.ts  —  Geração automática do arquivo robots.txt
 *
 * O que é robots.txt?
 *   Um arquivo de texto simples lido pelos crawlers (robôs) de mecanismos
 *   de busca (Google, Bing, etc.) antes de indexar o site. Ele informa:
 *   - Quais páginas podem ou não ser rastreadas
 *   - Onde está o sitemap (para acelerar a descoberta de URLs)
 *
 * Por que é importante para AdSense?
 *   O Google AdSense exige que o site seja indexado pelo Google Search.
 *   Um robots.txt bem configurado garante que o crawler acesse todas as
 *   páginas, o que melhora a qualidade da indexação e, consequentemente,
 *   a relevância dos anúncios exibidos (melhor targeting = maior CPC/RPM).
 *
 * Como funciona no Next.js 16?
 *   Basta exportar uma função default de `app/robots.ts`. O Next.js gera
 *   automaticamente a rota /robots.txt com o conteúdo retornado.
 *   Não é necessário criar um arquivo estático em /public.
 *
 * Resultado gerado em /robots.txt:
 *   User-Agent: *
 *   Allow: /
 *
 *   Sitemap: https://pomodoro-pixel.vercel.app/sitemap.xml
 */
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://pomodoro-pixel.workers.dev";
  return {
    rules: {
      // "*" significa: aplica esta regra a TODOS os crawlers
      userAgent: "*",
      // Permite rastrear qualquer caminho do site
      allow: "/",
    },
    // Endereço do sitemap — facilita a descoberta de URLs pelo Google
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
