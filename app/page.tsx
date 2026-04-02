/**
 * app/page.tsx  —  Página inicial (rota "/")
 *
 * No Next.js App Router, cada arquivo "page.tsx" dentro de app/ define
 * uma rota pública. Este arquivo corresponde à URL raiz "/".
 *
 * Por padrão, componentes em app/ são React Server Components (RSC):
 * renderizados no servidor, sem JavaScript no cliente. Como esta página
 * não tem interatividade própria (a lógica fica em PomodoroTimer), ela
 * pode ser um RSC — sem "use client".
 *
 * Estrutura da página (mobile-first):
 *   ┌──────────────────────┐
 *   │  Banner AdSense topo │  ← espaço reservado para monetização
 *   ├──────────────────────┤
 *   │  🍅 POMODORO PIXEL   │
 *   │  ┌────────────────┐  │
 *   │  │  Timer card    │  │  ← componente interativo (Client Component)
 *   │  └────────────────┘  │
 *   │  Explicação Pomodoro │
 *   ├──────────────────────┤
 *   │  Banner AdSense base │  ← fixo na parte inferior (sticky bottom)
 *   └──────────────────────┘
 */

/**
 * Importa o componente de timer. O alias "@/" mapeia para a raiz do projeto
 * (configurado em tsconfig.json como "paths": { "@/*": ["./*"] }).
 */
import PomodoroTimer from "@/components/PomodoroTimer";

export default function Home() {
  return (
    // Container principal: coluna flexível que ocupa toda a altura da tela
    <div className="flex flex-col min-h-screen">

      {/* ── Banner superior (AdSense) ──────────────────────────────────────
          Espaço reservado para um banner de 320×50 (tamanho mobile padrão).
          Quando o AdSense for configurado, basta substituir o conteúdo deste
          div pelo script/ins do Google Ads.                                 */}
      <div className="ad-banner w-full h-[60px]">
        ANÚNCIO — 320×50
      </div>

      {/* ── Conteúdo principal ─────────────────────────────────────────────
          flex-1 faz com que esta área cresça e ocupe o espaço disponível
          entre os dois banners.                                             */}
      <main className="flex flex-col flex-1 items-center gap-6 px-4 lg:px-10 py-6">

        {/* Título do aplicativo */}
        <h1 className="text-center" style={{ fontSize: "clamp(0.7rem, 1.5vw, 1.1rem)", letterSpacing: "0.08em", color: "#e05252" }}>
          🍅 POMODORO PIXEL
        </h1>

        {/* Em telas grandes (lg+), timer e info ficam lado a lado para
            aproveitar melhor o espaço horizontal. Em mobile permanecem
            empilhados verticalmente.                                         */}
        <div className="flex flex-col lg:flex-row gap-6 w-full max-w-[900px] lg:items-start">

          {/* Card que envolve o timer com a estilização pixel-art */}
          <div className="pixel-card w-full lg:w-[420px] lg:flex-shrink-0">
            {/* PomodoroTimer é um Client Component ("use client") —
                toda a lógica de useState/useEffect/intervalos fica lá */}
            <PomodoroTimer />
          </div>

          {/* ── Seção explicativa do Método Pomodoro ───────────────────────
              Conteúdo estático — renderizado no servidor, sem JavaScript
              adicional no cliente. Ótimo para SEO.                        */}
          <div className="pomodoro-info lg:flex-1">
            <h2>O QUE É O MÉTODO POMODORO?</h2>
            <p>
              O Método Pomodoro é uma técnica de gerenciamento de tempo criada por Francesco
              Cirillo nos anos 1980. Ela usa intervalos de foco para aumentar a produtividade.
            </p>
            <ul className="pomodoro-steps">
              <li>Escolha uma tarefa para realizar</li>
              <li>Trabalhe com foco total por 25 minutos</li>
              <li>Faça uma pausa curta de 5 minutos</li>
              <li>A cada 4 ciclos, faça uma pausa longa</li>
            </ul>
            <p>
              Repita o ciclo e acompanhe seu progresso. Com o tempo, sua concentração
              e produtividade aumentam naturalmente!
            </p>
          </div>
        </div>
      </main>

      {/* ── Banner inferior (AdSense) ───────────────────────────────────────
          "sticky bottom-0" mantém o banner visível no rodapé da tela
          enquanto o usuário rola o conteúdo — maximiza visibilidade do anúncio. */}
      <div className="ad-banner w-full h-[60px] sticky bottom-0">
        ANÚNCIO — 320×50
      </div>
    </div>
  );
}
