/**
 * Estrutura de uma tarefa individual do to-do list.
 * O campo `id` é gerado no cliente com `generateId()` para garantir
 * unicidade mesmo que o usuário adicione várias tarefas rapidamente.
 */
export type Task = {
  id: string;
  title: string;
  completed: boolean;
  /** Número estimado de pomodoros necessários para completar a tarefa (mín 1, máx 20) */
  pomodoroEstimate: number;
};

/**
 * Configurações de duração do timer Pomodoro.
 * Persistidas no localStorage para sobreviver a recarregamentos de página.
 */
export type TimerSettings = {
  workMinutes: number;
  breakMinutes: number;
  longBreakMinutes: number;
};
