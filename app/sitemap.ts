/**
 * app/sitemap.ts  —  Geração automática do sitemap XML
 *
 * O que é um sitemap?
 *   Um arquivo XML que lista todas as URLs públicas do site, com metadados
 *   como data de modificação, frequência de atualização e prioridade.
 *   Os mecanismos de busca usam o sitemap para descobrir e indexar páginas
 *   com mais eficiência — especialmente útil para sites novos ou com poucas
 *   referências externas.
 *
 * Por que é importante para SEO e AdSense?
 *   - Garante que o Google indexe TODAS as versões de idioma do site
 *   - Os atributos `hreflang` no sitemap evitam conteúdo duplicado:
 *     o Google entende que /pt e /en são versões do mesmo conteúdo,
 *     não páginas separadas competindo entre si
 *   - Melhor indexação → mais tráfego orgânico → mais receita com AdSense
 *
 * O que são as tags hreflang?
 *   São metadados que indicam ao Google qual versão de idioma servir a cada
 *   usuário. Exemplo:
 *     hreflang="pt-BR" → exibe /pt para usuários de língua portuguesa
 *     hreflang="en"    → exibe /en para usuários de língua inglesa
 *   Sem hreflang, o Google pode indexar apenas um dos URLs e ignorar o outro.
 *
 * Como funciona no Next.js 16?
 *   Basta exportar uma função default de `app/sitemap.ts`. O Next.js gera
 *   automaticamente a rota /sitemap.xml com o XML correto, incluindo as
 *   tags <xhtml:link> de alternates quando o campo `languages` é fornecido.
 *
 * Resultado gerado em /sitemap.xml (simplificado):
 *   <url>
 *     <loc>https://.../pt</loc>
 *     <xhtml:link hreflang="en"   href="https://.../en" />
 *     <xhtml:link hreflang="pt-BR" href="https://.../pt" />
 *     <changefreq>monthly</changefreq>
 *     <priority>1</priority>
 *   </url>
 *   <url>
 *     <loc>https://.../en</loc>
 *     ...
 *   </url>
 */
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://pomodoro-pixel.workers.dev";
  return [
    {
      // URL canônica da versão em português
      url: `${baseUrl}/pt`,
      // Data da última modificação — o Google usa para decidir se re-indexa
      lastModified: new Date(),
      // Com um timer que muda raramente, "monthly" é suficiente
      changeFrequency: "monthly",
      // Prioridade máxima: pt é o locale principal / padrão do site
      priority: 1,
      // Alternates hreflang: ensina ao Google as versões equivalentes em outros idiomas
      alternates: {
        languages: {
          en: `${baseUrl}/en`,
          "pt-BR": `${baseUrl}/pt`,
        },
      },
    },
    {
      // URL canônica da versão em inglês
      url: `${baseUrl}/en`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      // Prioridade ligeiramente menor que /pt (locale padrão)
      priority: 0.9,
      alternates: {
        languages: {
          en: `${baseUrl}/en`,
          "pt-BR": `${baseUrl}/pt`,
        },
      },
    },
  ];
}
