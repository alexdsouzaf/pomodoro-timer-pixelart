/**
 * middleware.ts  —  Middleware de roteamento (Next.js ≤15)
 *
 * O arquivo "middleware.ts" na raiz do projeto é o ponto de
 * interceptação de TODAS as requisições antes que elas cheguem às páginas.
 * Funciona no Edge Runtime (sem Node.js completo), portanto é extremamente
 * rápido — pode ser executado direto no CDN, sem passar pelo servidor.
 *
 * Responsabilidade deste arquivo:
 *   Detectar o idioma preferido do visitante e redirecionar para a URL
 *   correspondente (/pt ou /en) caso a URL acessada ainda não inclua um locale.
 *
 * Fluxo de uma requisição típica:
 *   1. Usuário acessa "/" (ou "/qualquer-coisa-sem-locale")
 *   2. middleware() é executado antes do React renderizar qualquer coisa
 *   3. getLocale() lê o cabeçalho Accept-Language do navegador
 *   4. middleware() emite um redirect 307 para "/pt/..." ou "/en/..."
 *   5. O Next.js renderiza a página correta com o idioma detectado
 *
 * Se a URL já contém um locale (/pt/... ou /en/...), o middleware passa adiante
 * sem fazer nada — evitando redirecionamentos infinitos.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Locales suportados pela aplicação. Adicione aqui para expandir idiomas. */
const locales = ["pt", "en"] as const;

/**
 * Locale padrão: exibido quando o navegador não indica preferência por
 * nenhum dos idiomas suportados, ou quando o Accept-Language está ausente.
 */
const defaultLocale = "pt";

/**
 * getLocale  —  Detecta o melhor locale a partir do cabeçalho Accept-Language.
 *
 * O cabeçalho Accept-Language enviado pelo navegador segue o formato RFC 5646:
 *   "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7"
 *
 * Os idiomas são separados por vírgula e listados em ordem de preferência
 * decrescente (q=1.0 implícito para o primeiro). Cada entrada pode ter um
 * "quality value" (q=...) indicando o grau de preferência.
 *
 * Estratégia adotada (suficiente para dois locales):
 *   - Divide por vírgula → obtém cada tag de idioma com seu q-value
 *   - Remove o q-value (tudo após ";") → fica só com o código de idioma
 *   - Percorre a lista em ordem de preferência
 *   - O primeiro código que começa com "en" ou "pt" vence
 *   - Se nenhum corresponder, retorna o locale padrão (pt)
 */
function getLocale(request: NextRequest): string {
  const acceptLanguage = request.headers.get("accept-language") ?? "";
  const preferred = acceptLanguage
    .split(",")
    .map((s) => s.split(";")[0].trim().toLowerCase())
    .find((tag) => tag.startsWith("en") || tag.startsWith("pt"));
  if (preferred?.startsWith("en")) return "en";
  return defaultLocale;
}

/**
 * middleware  —  Função principal exportada.
 *
 * Executada para toda requisição que corresponda ao `config.mixer` abaixo.
 * Retorna NextResponse.next() para deixar passar, ou NextResponse.redirect()
 * para redirecionar o usuário ao locale correto.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const pathnameHasLocale = locales.some(
    (locale) =>
      pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) return NextResponse.next();

  const locale = getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

/**
 * config.matcher  —  Define em quais caminhos o middleware deve ser executado.
 *
 * A regex exclui:
 *   _next/static   → arquivos CSS/JS gerados pelo Next.js
 *   _next/image    → endpoint de otimização de imagens
 *   favicon.ico    → ícone do site
 *   api/           → rotas de API (não precisam de locale)
 *   robots.txt     → arquivo para crawlers (gerado por app/robots.ts)
 *   sitemap.xml    → mapa do site (gerado por app/sitemap.ts)
 *   *.svg/png/...  → assets estáticos da pasta /public
 *
 * Tudo o mais (páginas HTML) passa pelo middleware para detecção de locale.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
