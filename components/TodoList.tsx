/**
 * TodoList.tsx
 *
 * Componente de lista de tarefas integrado ao Pomodoro Timer.
 *
 * Funcionalidades:
 *   - Adicionar tarefas (campo de texto + botão / Enter)
 *   - Editar tarefas (edição inline ao clicar no ícone de lápis)
 *   - Marcar como concluída (checkbox estilizado)
 *   - Excluir tarefas individualmente
 *   - Estimativa de pomodoros por tarefa (spinner numérico)
 *     → Exibe o tempo equivalente em minutos ou horas (se ≥ 60 min)
 *       baseado na duração de foco configurada no timer
 *   - Limpar todas as tarefas concluídas de uma vez
 *
 * Boas práticas de UX/UI aplicadas:
 *   - Feedback visual imediato (checkbox, strikethrough em concluídas)
 *   - Controles de estimativa com limites (1–20 pomodoros)
 *   - Ação confirmada com Enter no campo de texto/edição
 *   - Escape cancela edição sem salvar
 *   - Botão "Adicionar" desabilitado quando o campo está vazio
 *   - Botão "Editar" desabilitado para tarefas já concluídas
 *   - Contador de progresso (N concluídas / total) no cabeçalho
 *   - "Limpar concluídas" só aparece quando há tarefas concluídas
 */
"use client";

import { useState, useRef } from "react";

/**
 * Estrutura de uma tarefa individual.
 * O campo `id` é gerado no cliente com `generateId()` para garantir
 * unicidade mesmo que o usuário adicione várias tarefas rapidamente.
 */
type Task = {
  id: string;
  title: string;
  completed: boolean;
  /** Número estimado de pomodoros necessários para completar a tarefa (mín 1, máx 20) */
  pomodoroEstimate: number;
};

/**
 * Traduções necessárias para o componente.
 * Todas as strings visíveis ao usuário são recebidas como prop,
 * mantendo o componente agnóstico ao idioma.
 */
export interface TodoDict {
  title: string;
  addPlaceholder: string;
  addButton: string;
  noTasks: string;
  estimateLabel: string;
  deleteTitle: string;
  editTitle: string;
  saveTitle: string;
  cancelTitle: string;
  clearCompleted: string;
  pomodoroUnit: string;
  minuteUnit: string;
  hourUnit: string;
  tasksDone: string;
  tasksOf: string;
  /** Texto para o aria-label do checkbox ao marcar tarefa como concluída */
  checkComplete: string;
  /** Texto para o aria-label do checkbox ao desmarcar tarefa concluída */
  checkUndo: string;
  /** Texto para o aria-label do botão de decrementar estimativa */
  estimateDecrease: string;
  /** Texto para o aria-label do botão de incrementar estimativa */
  estimateIncrease: string;
  /** Texto para o aria-label do campo de edição inline */
  editInputLabel: string;
  /** Tooltip (title) exibido ao passar o mouse na linha de estimativa */
  estimateTooltip: string;
}

interface TodoListProps {
  dict: TodoDict;
  /**
   * Duração de um ciclo de foco em minutos (sincronizada com o timer configurado).
   * Usada para calcular a estimativa de tempo total de cada tarefa:
   *   tempo total = pomodoroEstimate × workMinutes
   */
  workMinutes: number;
}

/**
 * Formata o tempo total estimado de forma legível.
 *
 * Exemplos (com workMinutes = 25):
 *   formatEstimate(1, 25, "min", "h") → "25 min"
 *   formatEstimate(3, 25, "min", "h") → "1h 15min"
 *   formatEstimate(4, 25, "min", "h") → "1h 40min"
 *   formatEstimate(12, 25, "min", "h") → "5h"
 */
function formatEstimate(
  pomodoros: number,
  workMinutes: number,
  minuteUnit: string,
  hourUnit: string
): string {
  const totalMinutes = pomodoros * workMinutes;
  if (totalMinutes < 60) return `${totalMinutes} ${minuteUnit}`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0
    ? `${hours}${hourUnit} ${mins}${minuteUnit}`
    : `${hours}${hourUnit}`;
}

/**
 * Gera um ID único para cada tarefa usando timestamp + string aleatória.
 * Não usa `crypto.randomUUID()` para compatibilidade máxima com navegadores.
 */
function generateId(): string {
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function TodoList({ dict, workMinutes }: TodoListProps) {
  /** Lista de todas as tarefas (pendentes e concluídas) */
  const [tasks, setTasks] = useState<Task[]>([]);

  /** Valor digitado no campo "nova tarefa" */
  const [newTitle, setNewTitle] = useState("");

  /** ID da tarefa sendo editada inline (null = nenhuma em edição) */
  const [editingId, setEditingId] = useState<string | null>(null);

  /** Valor temporário da edição antes de salvar */
  const [editingTitle, setEditingTitle] = useState("");

  /** Ref para o campo "nova tarefa" — usado para manter o foco após adicionar */
  const inputRef = useRef<HTMLInputElement>(null);

  /** Ref para o campo de edição inline — usado para focar ao iniciar edição */
  const editRef = useRef<HTMLInputElement>(null);

  /* ── Handlers ─────────────────────────────────────────────────────────── */

  /** Adiciona uma nova tarefa com 1 pomodoro de estimativa padrão */
  const handleAddTask = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setTasks((prev) => [
      ...prev,
      { id: generateId(), title: trimmed, completed: false, pomodoroEstimate: 1 },
    ]);
    setNewTitle("");
    inputRef.current?.focus();
  };

  /** Adiciona a tarefa ao pressionar Enter no campo de entrada */
  const handleAddKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleAddTask();
  };

  /** Alterna o estado de conclusão de uma tarefa */
  const handleToggleComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
    // Se a tarefa sendo editada for marcada como concluída, cancela a edição
    if (editingId === id) setEditingId(null);
  };

  /** Remove uma tarefa permanentemente */
  const handleDelete = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
    if (editingId === id) setEditingId(null);
  };

  /** Inicia a edição inline do título de uma tarefa */
  const handleStartEdit = (task: Task) => {
    setEditingId(task.id);
    setEditingTitle(task.title);
    // setTimeout de 0ms aguarda o próximo ciclo de render para o input existir no DOM
    setTimeout(() => editRef.current?.focus(), 0);
  };

  /** Salva a edição e fecha o modo inline */
  const handleSaveEdit = (id: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, title: trimmed } : task))
    );
    setEditingId(null);
  };

  /** Descarta a edição sem salvar */
  const handleCancelEdit = () => setEditingId(null);

  /**
   * Altera a estimativa de pomodoros de uma tarefa.
   * `delta` é +1 (aumentar) ou -1 (diminuir).
   * Os limites [1, 20] impedem valores inválidos.
   */
  const handleEstimateChange = (id: string, delta: number) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              pomodoroEstimate: Math.max(
                1,
                Math.min(20, task.pomodoroEstimate + delta)
              ),
            }
          : task
      )
    );
  };

  /** Remove todas as tarefas concluídas de uma só vez */
  const handleClearCompleted = () =>
    setTasks((prev) => prev.filter((task) => !task.completed));

  /* ── Valores derivados ─────────────────────────────────────────────────── */

  const completedCount = tasks.filter((t) => t.completed).length;
  const hasCompleted = completedCount > 0;

  /* ── Renderização ──────────────────────────────────────────────────────── */

  return (
    <div className="todo-container">
      {/* ── Cabeçalho: título + contador de progresso ────────────────────── */}
      <div className="todo-header">
        <h2 className="todo-title">📋 {dict.title}</h2>
        {tasks.length > 0 && (
          <span className="todo-summary">
            {completedCount} {dict.tasksDone} {dict.tasksOf} {tasks.length}
          </span>
        )}
      </div>

      {/* ── Campo para adicionar nova tarefa ─────────────────────────────── */}
      <div className="todo-add-row">
        <input
          ref={inputRef}
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={handleAddKeyDown}
          placeholder={dict.addPlaceholder}
          className="pixel-input todo-add-input"
          maxLength={100}
          aria-label={dict.addPlaceholder}
        />
        <button
          onClick={handleAddTask}
          className="pixel-btn pixel-btn-green todo-add-btn"
          disabled={!newTitle.trim()}
          aria-label={dict.addButton}
        >
          {dict.addButton}
        </button>
      </div>

      {/* ── Lista de tarefas ou mensagem vazia ───────────────────────────── */}
      {tasks.length === 0 ? (
        <p className="todo-empty">{dict.noTasks}</p>
      ) : (
        <ul className="todo-list" aria-label={dict.title}>
          {tasks.map((task) => (
            <li
              key={task.id}
              className={`todo-item${task.completed ? " todo-item-completed" : ""}`}
            >
              {/* Linha principal: checkbox + título (ou input de edição) + ações */}
              <div className="todo-item-main">
                {/* Checkbox estilizado para marcar conclusão */}
                <button
                  className={`todo-checkbox${task.completed ? " todo-checkbox-checked" : ""}`}
                  onClick={() => handleToggleComplete(task.id)}
                  aria-label={task.completed ? dict.checkUndo : dict.checkComplete}
                  aria-pressed={task.completed}
                >
                  {task.completed ? "✓" : ""}
                </button>

                {/* Título ou campo de edição inline */}
                {editingId === task.id ? (
                  <input
                    ref={editRef}
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveEdit(task.id);
                      if (e.key === "Escape") handleCancelEdit();
                    }}
                    className="pixel-input todo-edit-input"
                    maxLength={100}
                    aria-label={dict.editInputLabel}
                  />
                ) : (
                  <span
                    className={`todo-item-title${task.completed ? " todo-item-title-done" : ""}`}
                  >
                    {task.title}
                  </span>
                )}

                {/* Botões de ação: editar/salvar/cancelar + excluir */}
                <div className="todo-actions">
                  {editingId === task.id ? (
                    <>
                      {/* Salvar edição */}
                      <button
                        className="todo-action-btn todo-save-btn"
                        onClick={() => handleSaveEdit(task.id)}
                        title={dict.saveTitle}
                        aria-label={dict.saveTitle}
                      >
                        ✓
                      </button>
                      {/* Cancelar edição */}
                      <button
                        className="todo-action-btn todo-cancel-btn"
                        onClick={handleCancelEdit}
                        title={dict.cancelTitle}
                        aria-label={dict.cancelTitle}
                      >
                        ✕
                      </button>
                    </>
                  ) : (
                    /* Iniciar edição — desabilitado para tarefas concluídas */
                    <button
                      className="todo-action-btn todo-edit-btn"
                      onClick={() => handleStartEdit(task)}
                      title={dict.editTitle}
                      aria-label={dict.editTitle}
                      disabled={task.completed}
                    >
                      ✎
                    </button>
                  )}
                  {/* Excluir tarefa */}
                  <button
                    className="todo-action-btn todo-delete-btn"
                    onClick={() => handleDelete(task.id)}
                    title={dict.deleteTitle}
                    aria-label={dict.deleteTitle}
                  >
                    🗑
                  </button>
                </div>
              </div>

              {/* ── Estimativa de pomodoros ─────────────────────────────────
                  Label "Estimativa" + Spinner (- [N] +) + ícone 🍅 + tempo estimado.
                  O title no container exibe o tooltip "Tempo estimado para conclusão".
                  O tempo é recalculado automaticamente quando workMinutes muda. */}
              <div
                className="todo-estimate"
                aria-label={dict.estimateLabel}
                title={dict.estimateTooltip}
              >
                {/* Label visível "Estimativa" */}
                <span className="todo-estimate-label">{dict.estimateLabel}</span>

                {/* Botão decrementar */}
                <button
                  className="todo-estimate-btn"
                  onClick={() => handleEstimateChange(task.id, -1)}
                  disabled={task.pomodoroEstimate <= 1}
                  aria-label={dict.estimateDecrease}
                >
                  -
                </button>

                {/* Número de pomodoros estimados */}
                <span className="todo-estimate-num" aria-live="polite">
                  {task.pomodoroEstimate}
                </span>

                {/* Botão incrementar */}
                <button
                  className="todo-estimate-btn"
                  onClick={() => handleEstimateChange(task.id, 1)}
                  disabled={task.pomodoroEstimate >= 20}
                  aria-label={dict.estimateIncrease}
                >
                  +
                </button>

                {/* Ícone de tomate representando o pomodoro */}
                <span
                  className="todo-estimate-icon"
                  title={dict.pomodoroUnit}
                  aria-hidden="true"
                >
                  🍅
                </span>

                {/* Tempo estimado total entre parênteses */}
                <span className="todo-estimate-time">
                  (
                  {formatEstimate(
                    task.pomodoroEstimate,
                    workMinutes,
                    dict.minuteUnit,
                    dict.hourUnit
                  )}
                  )
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ── Rodapé: limpar concluídas (só aparece quando há tarefas concluídas) */}
      {hasCompleted && (
        <div className="todo-footer">
          <button
            className="pixel-btn pixel-btn-red todo-clear-btn"
            onClick={handleClearCompleted}
          >
            {dict.clearCompleted} ({completedCount})
          </button>
        </div>
      )}
    </div>
  );
}
