import type { Task } from "./types";
import type { TodoRepository } from "./TodoRepository";

const STORAGE_KEY = "pomodoro-tasks";

/**
 * Implementação de TodoRepository usando o localStorage do navegador.
 *
 * As tarefas são serializadas em JSON e armazenadas sob a chave
 * "pomodoro-tasks". Erros de leitura/escrita (ex.: modo de navegação
 * privada com armazenamento desativado) são tratados silenciosamente.
 */
export class LocalStorageTodoRepository implements TodoRepository {
  load(): Task[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as Task[];
    } catch {
      return [];
    }
  }

  save(tasks: Task[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Falha silenciosa (ex.: armazenamento cheio ou desabilitado)
    }
  }
}
