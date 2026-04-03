"use client";

/**
 * TodoContext.tsx
 *
 * Contexto React que centraliza o estado e as operações do to-do list,
 * usando um TodoRepository para persistência.
 *
 * Por que um contexto?
 *   - Desacopla a lógica de negócio (operações CRUD + persistência) da
 *     camada de apresentação (TodoList.tsx).
 *   - Permite trocar a implementação de persistência (ex.: localStorage →
 *     API REST) sem alterar nenhum componente de UI — basta injetar um
 *     repositório diferente no TodoProvider.
 *
 * Uso:
 *   <TodoProvider>
 *     <TodoList />   ← usa useTodo() para ler/alterar tarefas
 *   </TodoProvider>
 *
 * Para injetar uma implementação alternativa (testes, banco de dados):
 *   <TodoProvider repository={new MinhaOutraImplementacao()}>
 *     ...
 *   </TodoProvider>
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Task } from "../lib/types";
import type { TodoRepository } from "../lib/TodoRepository";
import { LocalStorageTodoRepository } from "../lib/LocalStorageTodoRepository";

/** Gera um ID único para cada tarefa. */
function generateId(): string {
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Valor exposto pelo contexto: tarefas + operações CRUD. */
interface TodoContextValue {
  tasks: Task[];
  addTask: (title: string) => void;
  toggleComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  saveEdit: (id: string, title: string) => void;
  changeEstimate: (id: string, delta: number) => void;
  clearCompleted: () => void;
}

const TodoContext = createContext<TodoContextValue | null>(null);

interface TodoProviderProps {
  /**
   * Repositório usado para carregar e persistir as tarefas.
   * Padrão: LocalStorageTodoRepository (localStorage do navegador).
   * Injete uma implementação diferente para testes ou backends alternativos.
   */
  repository?: TodoRepository;
  children: React.ReactNode;
}

export function TodoProvider({ repository: repoProp, children }: TodoProviderProps) {
  /**
   * Garante uma única instância estável do repositório por ciclo de vida
   * do provider. Se um repositório for injetado via prop, ele é usado;
   * caso contrário, o LocalStorageTodoRepository é criado como padrão.
   */
  const repository = useMemo(
    () => repoProp ?? new LocalStorageTodoRepository(),
    [repoProp]
  );

  const [tasks, setTasks] = useState<Task[]>([]);

  /** Carrega as tarefas do repositório na primeira renderização do cliente. */
  useEffect(() => {
    setTasks(repository.load());
  }, [repository]);

  /**
   * Aplica um updater funcional ao estado, persiste o resultado no
   * repositório e atualiza o estado do React — tudo em uma única operação.
   */
  const updateTasks = useCallback(
    (updater: (prev: Task[]) => Task[]) => {
      setTasks((prev) => {
        const next = updater(prev);
        repository.save(next);
        return next;
      });
    },
    [repository]
  );

  const addTask = useCallback(
    (title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      updateTasks((prev) => [
        ...prev,
        { id: generateId(), title: trimmed, completed: false, pomodoroEstimate: 1 },
      ]);
    },
    [updateTasks]
  );

  const toggleComplete = useCallback(
    (id: string) => {
      updateTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, completed: !task.completed } : task
        )
      );
    },
    [updateTasks]
  );

  const deleteTask = useCallback(
    (id: string) => {
      updateTasks((prev) => prev.filter((task) => task.id !== id));
    },
    [updateTasks]
  );

  const saveEdit = useCallback(
    (id: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      updateTasks((prev) =>
        prev.map((task) => (task.id === id ? { ...task, title: trimmed } : task))
      );
    },
    [updateTasks]
  );

  const changeEstimate = useCallback(
    (id: string, delta: number) => {
      updateTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? {
                ...task,
                pomodoroEstimate: Math.max(1, Math.min(20, task.pomodoroEstimate + delta)),
              }
            : task
        )
      );
    },
    [updateTasks]
  );

  const clearCompleted = useCallback(() => {
    updateTasks((prev) => prev.filter((task) => !task.completed));
  }, [updateTasks]);

  const value = useMemo(
    () => ({
      tasks,
      addTask,
      toggleComplete,
      deleteTask,
      saveEdit,
      changeEstimate,
      clearCompleted,
    }),
    [tasks, addTask, toggleComplete, deleteTask, saveEdit, changeEstimate, clearCompleted]
  );

  return <TodoContext.Provider value={value}>{children}</TodoContext.Provider>;
}

/**
 * Hook para acessar as tarefas e operações do to-do list.
 * Deve ser usado dentro de um `<TodoProvider>`.
 */
export function useTodo(): TodoContextValue {
  const ctx = useContext(TodoContext);
  if (!ctx) {
    throw new Error("useTodo deve ser usado dentro de um <TodoProvider>");
  }
  return ctx;
}
