import type { Task } from "./types";

/**
 * Interface de repositório para persistência do to-do list.
 *
 * Ao depender desta interface (e não de uma implementação concreta),
 * a lógica da aplicação fica desacoplada da camada de armazenamento.
 * Trocar de localStorage para uma API REST ou banco de dados real
 * exige apenas uma nova classe que implemente esta interface.
 */
export interface TodoRepository {
  /** Carrega e retorna todas as tarefas armazenadas. */
  load(): Task[];
  /** Persiste o array completo de tarefas. */
  save(tasks: Task[]): void;
}
