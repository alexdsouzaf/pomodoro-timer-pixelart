/**
 * PomodoroApp.tsx
 *
 * Componente wrapper que conecta o PomodoroTimer ao TodoList.
 *
 * Por que este wrapper existe?
 *   O TodoList precisa saber a duração atual de um ciclo de foco
 *   (workMinutes) para calcular as estimativas de tempo das tarefas.
 *   Porém, `workMinutes` é gerenciado internamente pelo PomodoroTimer.
 *
 *   Para compartilhar esse valor sem acoplamento direto entre os dois
 *   componentes irmãos, "elevamos" (lift) o estado para este componente
 *   pai. O PomodoroTimer notifica via callback `onWorkMinutesChange`
 *   sempre que o usuário salva uma nova configuração — e o PomodoroApp
 *   repassa o valor atualizado ao TodoList via prop `workMinutes`.
 *
 * Estrutura:
 *   PomodoroApp (estado: workMinutes)
 *     ├── PomodoroTimer (notifica mudanças via onWorkMinutesChange)
 *     └── TodoList (recebe workMinutes para calcular estimativas)
 *
 * "use client" é necessário pois este componente usa useState.
 */
"use client";

import { useState } from "react";
import PomodoroTimer from "./PomodoroTimer";
import type { TimerDict } from "./PomodoroTimer";
import TodoList from "./TodoList";
import type { TodoDict } from "./TodoList";
import { TodoProvider } from "../contexts/TodoContext";

interface PomodoroAppProps {
  /** Textos localizados para o timer */
  timerDict: TimerDict;
  /** Textos localizados para a lista de tarefas */
  todoDict: TodoDict;
}

/** Duração padrão do ciclo de foco em minutos (padrão Pomodoro) */
const DEFAULT_WORK_MINUTES = 25;

export default function PomodoroApp({ timerDict, todoDict }: PomodoroAppProps) {
  /**
   * workMinutes é o estado compartilhado entre timer e lista de tarefas.
   * Começa com o valor padrão e é atualizado quando o usuário salva
   * uma nova configuração no modal do timer.
   */
  const [workMinutes, setWorkMinutes] = useState(DEFAULT_WORK_MINUTES);

  return (
    <TodoProvider>
      {/* Card do timer com estilização pixel-art */}
      <div className="pixel-card w-full">
        {/*
          PomodoroTimer recebe `onWorkMinutesChange` para notificar este
          wrapper quando a duração de foco é alterada via modal de config.
        */}
        <PomodoroTimer
          dict={timerDict}
          onWorkMinutesChange={setWorkMinutes}
        />
      </div>

      {/* Card da lista de tarefas — posicionado abaixo do timer */}
      <div className="pixel-card w-full">
        {/*
          TodoList recebe `workMinutes` atualizado para recalcular
          automaticamente as estimativas de tempo de todas as tarefas.
        */}
        <TodoList dict={todoDict} workMinutes={workMinutes} />
      </div>
    </TodoProvider>
  );
}
