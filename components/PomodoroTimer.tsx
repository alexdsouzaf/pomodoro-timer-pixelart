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
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { LocalStorageTimerRepository } from "../lib/LocalStorageTimerRepository";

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
  /** Desktop notification title */
  notificationTitle: string;
  /** Desktop notification body when a focus session ends */
  notificationWorkDone: string;
  /** Desktop notification body when a short break ends */
  notificationBreakDone: string;
  /** Desktop notification body when a long break ends */
  notificationLongBreakDone: string;
  /** Tooltip for the fullscreen enter button */
  fullscreenEnter: string;
  /** Tooltip for the fullscreen exit button */
  fullscreenExit: string;
}

/* ══════════════════════════════════════════════════════════════════════════
   ICON COMPONENTS
   Inline SVG icons sized for the pixel-art button style.
   ══════════════════════════════════════════════════════════════════════════ */

/** Floppy-disk "save" icon for the modal save button */
function SaveIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 14 14"
      fill="currentColor"
      aria-hidden="true"
      style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }}
    >
      {/* Outer casing */}
      <rect x="1" y="1" width="12" height="12" rx="0" ry="0" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {/* Label area (top slot) */}
      <rect x="3" y="1" width="6" height="4" />
      {/* Write-protect notch on label */}
      <rect x="4" y="2" width="2" height="2" fill="#000" opacity="0.4" />
      {/* Disk storage area */}
      <rect x="2" y="7" width="10" height="6" />
    </svg>
  );
}

/** X "cancel" icon for the modal cancel button */
function XIcon() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      aria-hidden="true"
      style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }}
    >
      <line x1="1" y1="1" x2="9" y2="9" />
      <line x1="9" y1="1" x2="1" y2="9" />
    </svg>
  );
}

/** Expand arrows icon — shown when NOT in fullscreen */
function FullscreenEnterIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <polyline points="1,5 1,1 5,1" />
      <polyline points="11,1 15,1 15,5" />
      <polyline points="15,11 15,15 11,15" />
      <polyline points="5,15 1,15 1,11" />
    </svg>
  );
}

/** Compress arrows icon — shown when IN fullscreen */
function FullscreenExitIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <polyline points="5,1 5,5 1,5" />
      <polyline points="11,5 15,5 15,1" />
      <polyline points="15,11 11,11 11,15" />
      <polyline points="1,11 5,11 5,15" />
    </svg>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   AUDIO HELPER
   Plays a short 3-note pixel-art beep using the Web Audio API.
   Called with the existing AudioContext (created on first user interaction).
   ══════════════════════════════════════════════════════════════════════════ */
function playNotificationSound(audioCtx: AudioContext) {
  try {
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    // Three ascending square-wave tones: A5 → C#6 → E6
    const notes = [880, 1108, 1320];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = "square";
      osc.frequency.value = freq;
      const t = audioCtx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  } catch {
    // Web Audio API not supported or context already closed — silently ignore
  }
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
   * Repositório para persistência das configurações do timer no localStorage.
   * Instância estável criada uma única vez por ciclo de vida do componente.
   */
  const timerRepository = useMemo(() => new LocalStorageTimerRepository(), []);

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

  /** Indica se o navegador está em modo tela cheia.
   * Atualizado pelos listeners de 'fullscreenchange'.
   */
  const [isFullscreen, setIsFullscreen] = useState(false);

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
   * secondsLeftRef espelha `secondsLeft` para que o tick possa ler o valor
   * corrente sem dependências extras no useCallback, permitindo também chamar
   * setMode/setSecondsLeft diretamente no corpo do tick (sem usar o padrão
   * de updater, que impediria chamar setSecondsLeft dentro de si mesmo).
   */
  const secondsLeftRef = useRef(secondsLeft);
  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  /**
   * breakMinutesRef espelha `breakMinutes` para que o tick possa inicializar
   * o descanso curto com o tempo correto ao trocar de modo automaticamente.
   */
  const breakMinutesRef = useRef(breakMinutes);
  useEffect(() => {
    breakMinutesRef.current = breakMinutes;
  }, [breakMinutes]);

  /**
   * Referência para o AudioContext reutilizável.
   * Criado na primeira vez que o usuário clica em INICIAR, garantindo
   * que existe uma interação do usuário antes de criar o contexto de áudio
   * (requisito dos navegadores modernos).
   */
  const audioCtxRef = useRef<AudioContext | null>(null);

  /**
   * Guarda o modo do timer que acabou de ser concluído.
   * Definido pelo tick e lido pelo efeito de notificação logo abaixo.
   * Usar ref em vez de state evita re-renders e o eslint react-hooks/set-state-in-effect.
   */
  const pendingNotificationRef = useRef<TimerMode | null>(null);

  /**
   * Ref que espelha o prop `dict` para que o efeito de notificação
   * possa sempre acessar as strings mais recentes sem declará-lo
   * como dependência (o que poderia disparar o efeito desnecessariamente).
   */
  const dictRef = useRef(dict);
  useEffect(() => {
    dictRef.current = dict;
  }, [dict]);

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
   * === EFEITO: monitorar mudanças de tela cheia ===
   * Atualiza `isFullscreen` sempre que o usuário entra ou sai do fullscreen.
   */
  useEffect(() => {
    const handleFSChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFSChange);
    return () => document.removeEventListener("fullscreenchange", handleFSChange);
  }, []);

  /**
   * === EFEITO: carregar configurações salvas do localStorage ===
   *
   * Executado apenas na montagem do componente (array de dependências vazio).
   * Recupera as configurações persistidas e aplica ao estado do timer,
   * garantindo que as preferências do usuário sobrevivam a recarregamentos de página.
   * O callback `onWorkMinutesChange` é chamado para sincronizar o valor
   * com componentes pai (ex.: PomodoroApp → TodoList).
   */
  useEffect(() => {
    const applySettings = () => {
      const saved = timerRepository.load();
      setWorkMinutes(saved.workMinutes);
      setBreakMinutes(saved.breakMinutes);
      setLongBreakMinutes(saved.longBreakMinutes);
      setConfigWork(saved.workMinutes);
      setConfigBreak(saved.breakMinutes);
      setConfigLongBreak(saved.longBreakMinutes);
      // Atualiza o display do timer (sempre em modo "work" e "idle" na montagem)
      setSecondsLeft(saved.workMinutes * 60);
      // Notifica o componente pai sobre a duração de foco carregada
      if (onWorkMinutesChange) onWorkMinutesChange(saved.workMinutes);
    };
    applySettings();
  // timerRepository é estável (useMemo com []) — executa apenas na montagem
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * === EFEITO: notificar e tocar som ao concluir um timer ===
   *
   * Disparado quando `status` muda para "idle".
   * Lê `pendingNotificationRef` para saber se a mudança foi causada pela
   * conclusão natural do timer (ref definida em tick) ou por um reset manual
   * do usuário (ref permanece null).
   * Não chama setState para evitar re-renders em cascata.
   */
  useEffect(() => {
    const completedMode = pendingNotificationRef.current;
    if (status !== "idle" || completedMode === null) return;
    pendingNotificationRef.current = null; // Limpa a ref (não é setState)

    // Toca o som de notificação pixel art
    if (audioCtxRef.current) {
      playNotificationSound(audioCtxRef.current);
    }

    // Envia notificação desktop se a permissão foi concedida
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      const d = dictRef.current;
      const body =
        completedMode === "work"
          ? d.notificationWorkDone
          : completedMode === "long-break"
            ? d.notificationLongBreakDone
            : d.notificationBreakDone;
      try {
        new Notification(d.notificationTitle, { body });
      } catch {
        // Ignore if notification creation fails (e.g., in restricted contexts)
      }
    }
  }, [status]);

  /**
   * === FUNÇÃO DE TICK (useCallback) ===
   *
   * useCallback memoiza a função para que ela não seja re-criada a cada
   * render. Isso é importante porque ela é usada como dependência do
   * useEffect abaixo — sem memoização, o efeito reiniciaria a cada render.
   *
   * Lê `secondsLeftRef.current` em vez de usar o padrão de updater funcional,
   * o que nos permite chamar setMode/setSecondsLeft diretamente no corpo da
   * função ao término do timer (o padrão updater impediria chamar o mesmo
   * setter dentro de si mesmo).
   * A ref é atualizada em sync por um useEffect dedicado, portanto o valor
   * lido aqui é sempre o da última renderização commitada — seguro para um
   * intervalo de 1 segundo.
   */
  const tick = useCallback(() => {
    const current = secondsLeftRef.current;

    if (current <= 1) {
      const completedMode = modeRef.current;

      // Registra o modo concluído para o efeito de notificação/som
      pendingNotificationRef.current = completedMode;

      // Para o timer
      setStatus("idle");

      if (completedMode === "work") {
        // Contabiliza o pomodoro concluído
        setPomodorosCompleted((c) => c + 1);
        // Seleciona automaticamente o descanso curto (sem iniciar)
        setMode("break");
        setSecondsLeft(breakMinutesRef.current * 60);
      } else {
        setSecondsLeft(0);
      }
    } else {
      setSecondsLeft(current - 1);
    }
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

  /**
   * Inicia o timer.
   * Também inicializa o AudioContext (requer gesto do usuário) e solicita
   * permissão para notificações desktop na primeira execução.
   */
  const handleStart = () => {
    // Inicializa o AudioContext na primeira interação do usuário
    if (!audioCtxRef.current && typeof window !== "undefined") {
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      } catch {
        // Web Audio API não suportado — prossegue sem som
      }
    }

    // Solicita permissão para notificações desktop (apenas uma vez)
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission().catch(() => {});
    }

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
   * As configurações são persistidas no localStorage para sobreviver
   * a recarregamentos de página.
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
    // Persiste as configurações no localStorage
    timerRepository.save({ workMinutes: work, breakMinutes: brk, longBreakMinutes: lng });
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

  /** Alterna entre modo tela cheia e modo normal */
  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen API não suportada ou negada pelo usuário — ignora silenciosamente
    }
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
            style={{ transition: "stroke-dashoffset 0.5s linear" }}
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

      {/* Botão de tela cheia — posição fixa no canto inferior direito */}
      <button
        onClick={handleToggleFullscreen}
        className="pixel-fullscreen-btn"
        title={isFullscreen ? dict.fullscreenExit : dict.fullscreenEnter}
        aria-label={isFullscreen ? dict.fullscreenExit : dict.fullscreenEnter}
      >
        {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
      </button>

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
                {/* Botão salvar com ícone de disquete */}
                <button onClick={handleSaveConfig} className="pixel-btn pixel-btn-green">
                  <SaveIcon />
                  {dict.save}
                </button>
                {/* Botão cancelar com ícone de X */}
                <button
                  onClick={() => setShowConfig(false)}
                  className="pixel-btn pixel-btn-gray"
                >
                  <XIcon />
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
