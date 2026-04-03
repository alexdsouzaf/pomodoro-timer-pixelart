/**
 * app/[lang]/dictionaries.ts  —  Carregador de dicionários de tradução
 *
 * O que é um dicionário neste contexto?
 *   Um arquivo JSON que contém todos os textos da interface em um determinado
 *   idioma. Funciona como um mapa chave → texto traduzido.
 *   Ex.: dict.timer.start === "▶ INICIAR"  (pt)
 *        dict.timer.start === "▶ START"    (en)
 *
 * Por que usar import() dinâmico em vez de require() ou import estático?
 *   import() retorna uma Promise e carrega o JSON de forma lazy (sob demanda).
 *   Isso garante que apenas o dicionário do locale atual seja enviado ao
 *   servidor — o dicionário do outro idioma nunca é carregado desnecessariamente.
 *
 * Por que "server-only"?
 *   A diretiva `import "server-only"` impede que este módulo seja importado
 *   acidentalmente em Client Components ("use client"). Os arquivos JSON de
 *   tradução nunca chegam ao bundle do navegador — economizando kilobytes e
 *   evitando exposição de textos que ainda não foram renderizados.
 *
 * Como expandir para um novo idioma:
 *   1. Crie dictionaries/es.json com as mesmas chaves de pt.json
 *   2. Adicione "es" ao objeto `dictionaries` abaixo
 *   3. Adicione "es" ao array `locales`
 *   4. Adicione { lang: "es" } em generateStaticParams() do layout
 *   5. Atualize proxy.ts para reconhecer o novo locale no Accept-Language
 */
import "server-only";

/**
 * Mapa de locales → funções de import dinâmico.
 * Cada função retorna uma Promise com o conteúdo do JSON correspondente.
 * O TypeScript infere o tipo Locale como "pt" | "en" a partir das chaves.
 */
const dictionaries = {
  pt: () =>
    import("@/dictionaries/pt.json").then((module) => module.default),
  en: () =>
    import("@/dictionaries/en.json").then((module) => module.default),
};

/** Tipo que representa um locale válido: "pt" | "en" */
export type Locale = keyof typeof dictionaries;

/** Lista de todos os locales suportados — usada em generateStaticParams */
export const locales: Locale[] = ["pt", "en"];

/** Locale exibido quando nenhuma preferência é detectada */
export const defaultLocale: Locale = "pt";

/**
 * hasLocale  —  Type guard: verifica se uma string é um locale suportado.
 *
 * Usar como type guard (retorna `locale is Locale`) permite ao TypeScript
 * estreitar o tipo de `locale` de `string` para `Locale` após a chamada,
 * eliminando a necessidade de casts manuais e evitando erros em tempo de execução.
 *
 * Exemplo de uso:
 *   if (!hasLocale(lang)) notFound();  // depois disso, lang é do tipo Locale
 */
export const hasLocale = (locale: string): locale is Locale =>
  locale in dictionaries;

/**
 * getDictionary  —  Carrega e retorna o dicionário do locale informado.
 *
 * É uma função async pois usa import() dinâmico. Deve ser chamada em
 * Server Components (layout.tsx, page.tsx) — nunca em Client Components.
 */
export const getDictionary = async (locale: Locale) =>
  dictionaries[locale]();
