import PomodoroTimer from "@/components/PomodoroTimer";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Top AdSense banner */}
      <div className="ad-banner w-full h-[60px]">
        ANÚNCIO — 320×50
      </div>

      {/* Main content */}
      <main className="flex flex-col flex-1 items-center gap-6 px-4 py-6">
        {/* App title */}
        <h1 className="text-center" style={{ fontSize: "0.7rem", letterSpacing: "0.08em", color: "#e05252" }}>
          🍅 POMODORO PIXEL
        </h1>

        {/* Timer card */}
        <div className="pixel-card w-full max-w-[400px]">
          <PomodoroTimer />
        </div>

        {/* Pomodoro explanation */}
        <div className="pomodoro-info">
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
      </main>

      {/* Bottom AdSense banner */}
      <div className="ad-banner w-full h-[60px] sticky bottom-0">
        ANÚNCIO — 320×50
      </div>
    </div>
  );
}
