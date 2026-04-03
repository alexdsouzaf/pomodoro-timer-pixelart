/**
 * app/[lang]/page.tsx  —  Página inicial localizada (rota "/pt" ou "/en")
 *
 * Este arquivo é um React Server Component (sem "use client"). Ele recebe
 * o parâmetro `lang` do segmento dinâmico [lang] da URL e usa para:
 *   1. Verificar se o locale é suportado (se não for, retorna 404)
 *   2. Carregar o dicionário correspondente ao idioma
 *   3. Renderizar todo o conteúdo da página com os textos localizados
 *
 * Por ser um Server Component, todo o carregamento e a renderização
 * acontecem no servidor — o cliente recebe HTML pronto, o que é ideal
 * para SEO (conteúdo visível para crawlers) e para AdSense (os bots do
 * Google Ads conseguem ler o contexto da página para segmentar os anúncios).
 *
 * Estrutura da página (mobile-first):
 *   ┌──────────────────────┐
 *   │  Banner AdSense topo │  ← espaço reservado para monetização
 *   ├──────────────────────┤
 *   │  🍅 POMODORO PIXEL   │
 *   │  ┌────────────────┐  │
 *   │  │  Timer card    │  │  ← componente interativo (Client Component)
 *   │  └────────────────┘  │
 *   │  Explicação Pomodoro │  ← conteúdo estático para SEO
 *   ├──────────────────────┤
 *   │  Banner AdSense base │  ← fixo na parte inferior (sticky bottom)
 *   └──────────────────────┘
 */
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "./dictionaries";
import PomodoroTimer from "@/components/PomodoroTimer";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;

  // Se o visitante acessar um locale inexistente (ex.: /fr), retorna 404.
  // hasLocale é um type guard: após este if, `lang` é do tipo Locale.
  if (!hasLocale(lang)) notFound();

  // Carrega o dicionário do locale solicitado (pt.json ou en.json)
  const dict = await getDictionary(lang);
  // Atalho para os textos da página — facilita leitura do JSX abaixo
  const p = dict.page;

  return (
    // Container principal: coluna flexível que ocupa toda a altura da tela
    <div className="flex flex-col min-h-screen">

      {/* ── Banner superior (AdSense) ──────────────────────────────────────
          Espaço reservado para um banner de 320×50 (tamanho mobile padrão).
          Quando o AdSense for configurado, substitua o conteúdo deste div
          pelo script/ins do Google Ads.                                    */}
      <div className="ad-banner w-full h-[60px]">
        {p.ad}
      </div>

      {/* ── Conteúdo principal ─────────────────────────────────────────────
          flex-1 faz com que esta área cresça e ocupe o espaço disponível
          entre os dois banners.                                             */}
      <main className="flex flex-col flex-1 items-center gap-6 px-4 py-6">

        {/* Título do aplicativo — texto vem do dicionário */}
        <h1
          className="text-center"
          style={{
            fontSize: "clamp(1rem, 2.5vw, 1.5rem)",
            letterSpacing: "0.08em",
            color: "#e05252",
          }}
        >
          {p.title}
        </h1>

        {/* Coluna central com largura máxima para desktops */}
        <div className="flex flex-col gap-6 w-full max-w-[680px]">

          {/* Card do timer com estilização pixel-art */}
          <div className="pixel-card w-full">
            {/*
              PomodoroTimer é um Client Component ("use client") pois usa
              useState/useEffect para controlar o cronômetro. Recebe `dict.timer`
              com todos os textos dos botões e labels — não tem strings em PT/EN
              hardcoded dentro do componente.
            */}
            <PomodoroTimer dict={dict.timer} />
          </div>

          {/* ── Seção explicativa do Método Pomodoro ───────────────────────
              Conteúdo estático renderizado no servidor. Textos longos visíveis
              para o crawler do Google — contribuem para SEO e contextualizam
              os anúncios do AdSense.                                         */}
          <div className="pomodoro-info">
            <h2>{p.about.heading}</h2>
            <p>{p.about.description}</p>
            <ul className="pomodoro-steps">
              {/* key={i} usa o índice porque a ordem dos passos é estável */}
              {p.about.steps.map((step: string, i: number) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <p>{p.about.conclusion}</p>
          </div>
        </div>
      </main>

      {/* ── Banner inferior (AdSense) ───────────────────────────────────────
          "sticky bottom-0" mantém o banner visível no rodapé enquanto o
          usuário rola — maximiza a visibilidade do anúncio.                 */}
      <div className="ad-banner w-full h-[60px] sticky bottom-0">
        {p.ad}
      </div>
    </div>
  );
}
