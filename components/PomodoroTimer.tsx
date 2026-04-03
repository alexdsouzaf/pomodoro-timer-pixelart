/**
 * PomodoroTimer.tsx
 *
 * Componente principal do timer. Toda a lógica de estado do cronômetro
 * fica aqui, mantendo app/page.tsx limpo e focado apenas em layout.
 *
 * "use client" é uma diretiva obrigatória do Next.js App Router para
 * componentes que usam hooks (useState, useEffect, etc.) ou eventos do
 * navegador (onClick, onChange…). Sem ela, o componente seria renderizado
 * apenas no servidor e não teria interatividade.
 */
"use client";

/**
 * Imports do React:
 * - useState   → armazena valores que, quando alterados, re-renderizam o componente
 * - useEffect  → executa código como efeito colateral (ex.: iniciar/parar intervalo)
 * - useRef     → guarda uma referência mutável sem causar re-render (ex.: ID do intervalo)
 * - useCallback → memoiza funções para evitar re-criações desnecessárias a cada render
 */
import { useState, useEffect, useRef, useCallback } from "react";

/**
 * Tipos TypeScript para descrever os estados possíveis do timer.
 * Usar tipos literais de string ("work" | "break") em vez de strings
 * genéricas evita erros de digitação e torna o código auto-documentado.
 */
type TimerMode = "work" | "break" | "long-break"; // modo atual: foco, descanso ou pausa longa
type TimerStatus = "idle" | "running" | "paused"; // estado atual do cronômetro

/** Duração padrão do ciclo de foco (25 min é o padrão do método Pomodoro) */
const DEFAULT_WORK_MINUTES = 25;
/** Duração padrão do descanso curto (5 min) */
const DEFAULT_BREAK_MINUTES = 5;
/** Duração padrão da pausa longa (15 min) */
const DEFAULT_LONG_BREAK_MINUTES = 15;
/** Número de pomodoros a concluir antes de sugerir pausa longa */
const POMODOROS_BEFORE_LONG_BREAK = 4;

/** Translations passed down from the server page component. */
export interface TimerDict {
  focusTab: string;
  breakTab: string;
  longBreakTab: string;
  workLabel: string;
  breakLabel: string;
  longBreakLabel: string;
  start: string;
  pause: string;
  reset: string;
  config: string;
  configTitle: string;
  workMinutes: string;
  breakMinutes: string;
  longBreakMinutes: string;
  pomodorosLabel: string;
  longBreakSuggestion: string;
  save: string;
  cancel: string;
}

interface PomodoroTimerProps {
  dict: TimerDict;
  /**
   * Callback opcional chamado sempre que o usuário salva uma nova duração
   * de foco via modal de configuração. Permite que componentes pai (ex.:
   * PomodoroApp) sincronizem a duração do pomodoro com o TodoList.
   */
  onWorkMinutesChange?: (minutes: number) => void;
}

export default function PomodoroTimer({ dict, onWorkMinutesChange }: PomodoroTimerProps) {
  /**
   * === ESTADOS (useState) ===
   *
   * Cada chamada de useState retorna [valorAtual, funçãoParaAtualizar].
   * Quando a função de atualização é chamada, o React re-renderiza o
   * componente com o novo valor.
   */

  /** Indica se estamos no ciclo de foco ou descanso */
  const [mode, setMode] = useState<TimerMode>("work");

  /** Indica se o timer está parado, rodando ou pausado */
  const [status, setStatus] = useState<TimerStatus>("idle");

  /**
   * workMinutes agora é configurável pelo usuário via modal.
   */
  const [workMinutes, setWorkMinutes] = useState(DEFAULT_WORK_MINUTES);

  /** Duração do descanso curto em minutos — pode ser alterada pelo usuário via modal */
  const [breakMinutes, setBreakMinutes] = useState(DEFAULT_BREAK_MINUTES);

  /** Duração da pausa longa em minutos — pode ser alterada pelo usuário via modal */
  const [longBreakMinutes, setLongBreakMinutes] = useState(DEFAULT_LONG_BREAK_MINUTES);

  /** Segundos restantes no cronômetro — é o valor exibido na tela */
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_WORK_MINUTES * 60);

  /** Controla a visibilidade do modal de configuração */
  const [showConfig, setShowConfig] = useState(false);

  /** Número de ciclos de foco concluídos naturalmente (timer chegou a zero) */
  const [pomodorosCompleted, setPomodorosCompleted] = useState(0);

  /**
   * Valores temporários enquanto o usuário edita no modal.
   * Só são aplicados quando o usuário clica em "SALVAR".
   */
  const [configBreak, setConfigBreak] = useState(DEFAULT_BREAK_MINUTES);
  const [configWork, setConfigWork] = useState(DEFAULT_WORK_MINUTES);
  const [configLongBreak, setConfigLongBreak] = useState(DEFAULT_LONG_BREAK_MINUTES);

  /**
   * useRef guarda o ID retornado por setInterval.
   * Usamos ref em vez de state porque mudar o ID do intervalo não deve
   * disparar uma re-renderização — é apenas uma referência interna.
   */
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /**
   * modeRef espelha o estado `mode` em uma ref mutável.
   * Isso permite que o callback `tick` (memoizado com useCallback)
   * leia o modo atual sem precisar de `mode` como dependência,
   * evitando o reinício desnecessário do intervalo a cada troca de modo.
   */
  const modeRef = useRef<TimerMode>(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  /**
   * === DERIVAÇÕES (valores calculados a partir do estado) ===
   * Não precisam ser estado separado pois sempre dependem de outros estados.
   */

  /** Total de segundos do ciclo atual (para calcular o progresso do anel) */
  const totalSeconds =
    mode === "work"
      ? workMinutes * 60
      : mode === "long-break"
        ? longBreakMinutes * 60
        : breakMinutes * 60;

  /**
   * Progresso de 1.0 (início) até 0.0 (fim).
   * Usado para animar o anel SVG: quando progress=1, o anel está cheio;
   * quando progress=0, o anel está vazio.
   */
  const progress = secondsLeft / totalSeconds;

  /**
   * === FUNÇÃO DE TICK (useCallback) ===
   *
   * useCallback memoiza a função para que ela não seja re-criada a cada
   * render. Isso é importante porque ela é usada como dependência do
   * useEffect abaixo — sem memoização, o efeito reiniciaria a cada render.
   *
   * O padrão "setSecondsLeft(prev => ...)" (forma funcional) garante que
   * sempre lemos o valor mais atualizado do estado, mesmo dentro do closure
   * do intervalo que foi criado anteriormente.
   */
  const tick = useCallback(() => {
    setSecondsLeft((prev) => {
      if (prev <= 1) {
        // Timer chegou a zero: para automaticamente
        setStatus("idle");
        // Se estávamos em modo foco, contabiliza o pomodoro concluído
        if (modeRef.current === "work") {
          setPomodorosCompleted((c) => c + 1);
        }
        return 0;
      }
      return prev - 1; // decrementa 1 segundo
    });
  }, []);

  /**
   * === EFEITO COLATERAL: gerenciar o intervalo (useEffect) ===
   *
   * useEffect executa após cada render em que as dependências [status, tick]
   * mudaram. A função de limpeza (return () => ...) é chamada antes do
   * próximo efeito ou quando o componente é desmontado, evitando vazamentos
   * de memória (memory leaks) com intervalos orfãos.
   */
  useEffect(() => {
    if (status === "running") {
      // Inicia um intervalo que chama tick() a cada 1000ms (1 segundo)
      intervalRef.current = setInterval(tick, 1000);
    } else {
      // Pausado ou idle: cancela o intervalo se ele existir
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    // Limpeza: garante que o intervalo seja cancelado ao desmontar o componente
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status, tick]);

  /**
   * === HANDLERS (funções de evento) ===
   * Cada handler atualiza o estado e o Next.js/React cuida do re-render.
   */

  /** Inicia o timer. Se já chegou a zero, reinicia os segundos antes de começar. */
  const handleStart = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(
        mode === "work"
          ? workMinutes * 60
          : mode === "long-break"
            ? longBreakMinutes * 60
            : breakMinutes * 60
      );
    }
    setStatus("running");
  };

  /** Pausa o timer mantendo os segundos restantes */
  const handlePause = () => setStatus("paused");

  /** Reseta o timer para o valor inicial do modo atual */
  const handleReset = () => {
    setStatus("idle");
    setSecondsLeft(
      mode === "work"
        ? workMinutes * 60
        : mode === "long-break"
          ? longBreakMinutes * 60
          : breakMinutes * 60
    );
  };

  /** Muda para o modo descanso e reinicia o timer com o tempo de descanso */
  const handleSwitchToBreak = () => {
    setStatus("idle");
    setMode("break");
    setSecondsLeft(breakMinutes * 60);
  };

  /** Muda para o modo foco e reinicia o timer com o tempo de trabalho */
  const handleSwitchToWork = () => {
    setStatus("idle");
    setMode("work");
    setSecondsLeft(workMinutes * 60);
  };

  /** Muda para o modo pausa longa e reinicia o timer com o tempo de pausa longa */
  const handleSwitchToLongBreak = () => {
    setStatus("idle");
    setMode("long-break");
    setSecondsLeft(longBreakMinutes * 60);
  };

  /**
   * Salva todas as configurações de tempo.
   * Math.max/min garantem que os valores fiquem dentro dos limites,
   * independentemente do que o usuário digitou no input.
   */
  const handleSaveConfig = () => {
    const work = Math.max(1, Math.min(120, configWork));
    const brk = Math.max(1, Math.min(60, configBreak));
    const lng = Math.max(1, Math.min(60, configLongBreak));
    setWorkMinutes(work);
    setBreakMinutes(brk);
    setLongBreakMinutes(lng);
    setConfigWork(work);
    setConfigBreak(brk);
    setConfigLongBreak(lng);
    // Se estamos no modo correspondente, atualiza o timer imediatamente
    if (mode === "work") setSecondsLeft(work * 60);
    else if (mode === "break") setSecondsLeft(brk * 60);
    else if (mode === "long-break") setSecondsLeft(lng * 60);
    // Notifica o componente pai sobre a nova duração de foco,
    // permitindo que o TodoList atualize as estimativas de tempo.
    if (onWorkMinutesChange) onWorkMinutesChange(work);
    setShowConfig(false); // fecha o modal
  };

  /** Abre o modal de configuração com os valores atuais */
  const handleOpenConfig = () => {
    setConfigWork(workMinutes);
    setConfigBreak(breakMinutes);
    setConfigLongBreak(longBreakMinutes);
    setShowConfig(true);
  };

  /**
   * === FORMATAÇÃO DO TEMPO ===
   *
   * Math.floor(secondsLeft / 60) → minutos inteiros
   * secondsLeft % 60             → segundos restantes
   * padStart(2, "0")             → garante dois dígitos (ex.: "05" em vez de "5")
   */
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeStr = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  /**
   * === CÁLCULO DO ANEL SVG (stroke-dasharray / stroke-dashoffset) ===
   *
   * O anel é um <circle> SVG com raio 90px.
   * Circunferência = 2 × π × raio ≈ 565px.
   *
   * stroke-dasharray define o comprimento total do traço tracejado.
   * stroke-dashoffset define o deslocamento inicial do traço.
   *
   * Ao animar dashOffset de 0 (anel cheio) até circumference (anel vazio),
   * criamos o efeito de "esvaziamento" do progresso.
   * O SVG é rotacionado -90° para que o anel comece no topo (12h).
   */
  const circumference = 2 * Math.PI * 90;
  const dashOffset = circumference * (1 - progress);

  /**
   * Indica se o app deve sugerir uma pausa longa.
   * Exibido quando o usuário completou um múltiplo de 4 pomodoros
   * (ex.: 4, 8, 12…) e ainda não está no modo pausa longa.
   */
  const suggestLongBreak =
    pomodorosCompleted > 0 &&
    pomodorosCompleted % POMODOROS_BEFORE_LONG_BREAK === 0 &&
    mode !== "long-break";

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* Abas de modo: FOCO, DESCANSO ou PAUSA LONGA
          A classe "active" é adicionada dinamicamente conforme o modo atual */}
      <div className="flex gap-2 pixel-tabs">
        <button
          onClick={handleSwitchToWork}
          className={`pixel-tab ${mode === "work" ? "active" : ""}`}
        >
          {dict.focusTab}
        </button>
        <button
          onClick={handleSwitchToBreak}
          className={`pixel-tab ${mode === "break" ? "active" : ""}`}
        >
          {dict.breakTab}
        </button>
        <button
          onClick={handleSwitchToLongBreak}
          className={`pixel-tab ${mode === "long-break" ? "active" : ""}`}
        >
          {dict.longBreakTab}
        </button>
      </div>

      {/* Anel de progresso SVG + display do tempo
          "relative" no container + "absolute" no texto centraliza o conteúdo
          dentro do círculo */}
      <div className="relative flex items-center justify-center">
        <svg width="220" height="220" className="rotate-[-90deg]">
          {/* Círculo de fundo (trilha cinza escura) */}
          <circle
            cx="110"
            cy="110"
            r="90"
            fill="none"
            stroke="#2d2d2d"
            strokeWidth="12"
          />
          {/* Círculo animado de progresso
              - stroke muda de cor conforme o modo (vermelho=foco, azul=descanso, roxo=pausa longa)
              - strokeDashoffset é animado via CSS transition para suavizar o tick */}
          <circle
            cx="110"
            cy="110"
            r="90"
            fill="none"
            stroke={mode === "work" ? "#e05252" : mode === "long-break" ? "#c880e8" : "#52a8e0"}
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="square"
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
        </svg>
        {/* Texto centralizado sobre o anel */}
        <div className="absolute flex flex-col items-center">
          <span className="pixel-time">{timeStr}</span>
          <span className="pixel-mode-label">
            {mode === "work" ? dict.workLabel : mode === "long-break" ? dict.longBreakLabel : dict.breakLabel}
          </span>
        </div>
      </div>

      {/* Botões de controle
          Renderização condicional: se o timer está rodando, mostra PAUSAR;
          caso contrário, mostra INICIAR */}
      <div className="flex flex-wrap justify-center gap-3">
        {status !== "running" ? (
          <button onClick={handleStart} className="pixel-btn pixel-btn-green">
            {dict.start}
          </button>
        ) : (
          <button onClick={handlePause} className="pixel-btn pixel-btn-yellow">
            {dict.pause}
          </button>
        )}
        <button onClick={handleReset} className="pixel-btn pixel-btn-gray">
          {dict.reset}
        </button>
        <button
          onClick={handleOpenConfig}
          className="pixel-btn pixel-btn-blue"
        >
          {dict.config}
        </button>
      </div>

      {/* Contador de pomodoros concluídos
          Exibido sempre, mostrando quantos ciclos de foco foram completados */}
      <div className="pixel-pomodoro-counter">
        <span>{dict.pomodorosLabel}</span>
        <span>{pomodorosCompleted}</span>
      </div>

      {/* Banner de sugestão de pausa longa
          Aparece quando o usuário completa 4 (ou múltiplos de 4) pomodoros
          e ainda não está no modo pausa longa */}
      {suggestLongBreak && (
        <div className="pixel-suggestion">
          {dict.longBreakSuggestion}
        </div>
      )}

      {/* Modal de configuração
          Renderizado condicionalmente com {showConfig && ...}.
          Clicar no overlay (fundo escuro) fecha o modal.
          e.stopPropagation() no painel interno impede que o clique
          "borbulhe" até o overlay e feche o modal inadvertidamente. */}
      {showConfig && (
        <div className="pixel-modal-overlay" onClick={() => setShowConfig(false)}>
          <div
            className="pixel-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="pixel-modal-title">{dict.configTitle}</h2>
            <div className="flex flex-col items-center gap-4 mt-4">
              {/* Configuração do tempo de foco */}
              <label className="pixel-label">{dict.workMinutes}</label>
              <div className="flex items-center gap-3">
                <button
                  className="pixel-btn pixel-btn-gray pixel-btn-stepper px-3 py-2"
                  onClick={() => setConfigWork((v) => Math.max(1, v - 1))}
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={configWork}
                  onChange={(e) => setConfigWork(Number(e.target.value))}
                  className="pixel-input w-16 text-center"
                />
                <button
                  className="pixel-btn pixel-btn-gray pixel-btn-stepper px-3 py-2"
                  onClick={() => setConfigWork((v) => Math.min(120, v + 1))}
                >
                  +
                </button>
              </div>

              {/* Configuração do tempo de descanso curto */}
              <label className="pixel-label">{dict.breakMinutes}</label>
              <div className="flex items-center gap-3">
                <button
                  className="pixel-btn pixel-btn-gray pixel-btn-stepper px-3 py-2"
                  onClick={() => setConfigBreak((v) => Math.max(1, v - 1))}
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={configBreak}
                  onChange={(e) => setConfigBreak(Number(e.target.value))}
                  className="pixel-input w-16 text-center"
                />
                <button
                  className="pixel-btn pixel-btn-gray pixel-btn-stepper px-3 py-2"
                  onClick={() => setConfigBreak((v) => Math.min(60, v + 1))}
                >
                  +
                </button>
              </div>

              {/* Configuração do tempo de descanso longo */}
              <label className="pixel-label">{dict.longBreakMinutes}</label>
              <div className="flex items-center gap-3">
                <button
                  className="pixel-btn pixel-btn-gray pixel-btn-stepper px-3 py-2"
                  onClick={() => setConfigLongBreak((v) => Math.max(1, v - 1))}
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={configLongBreak}
                  onChange={(e) => setConfigLongBreak(Number(e.target.value))}
                  className="pixel-input w-16 text-center"
                />
                <button
                  className="pixel-btn pixel-btn-gray pixel-btn-stepper px-3 py-2"
                  onClick={() => setConfigLongBreak((v) => Math.min(60, v + 1))}
                >
                  +
                </button>
              </div>

              <div className="flex gap-3 mt-2">
                <button onClick={handleSaveConfig} className="pixel-btn pixel-btn-green">
                  {dict.save}
                </button>
                <button
                  onClick={() => setShowConfig(false)}
                  className="pixel-btn pixel-btn-gray"
                >
                  {dict.cancel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
