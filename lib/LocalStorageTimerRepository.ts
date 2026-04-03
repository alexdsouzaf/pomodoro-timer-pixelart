import type { TimerSettings } from "./types";

const STORAGE_KEY = "pomodoro-timer-settings";

const DEFAULT_SETTINGS: TimerSettings = {
  workMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
};

/**
 * Repositório de configurações do timer usando o localStorage do navegador.
 *
 * As configurações são serializadas em JSON e armazenadas sob a chave
 * "pomodoro-timer-settings". Erros de leitura/escrita (ex.: modo de
 * navegação privada com armazenamento desativado) são tratados silenciosamente,
 * retornando os valores padrão do método Pomodoro.
 */
export class LocalStorageTimerRepository {
  load(): TimerSettings {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        return { ...DEFAULT_SETTINGS };
      }
      const obj = parsed as Record<string, unknown>;
      return {
        workMinutes:
          typeof obj.workMinutes === "number"
            ? obj.workMinutes
            : DEFAULT_SETTINGS.workMinutes,
        breakMinutes:
          typeof obj.breakMinutes === "number"
            ? obj.breakMinutes
            : DEFAULT_SETTINGS.breakMinutes,
        longBreakMinutes:
          typeof obj.longBreakMinutes === "number"
            ? obj.longBreakMinutes
            : DEFAULT_SETTINGS.longBreakMinutes,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  save(settings: TimerSettings): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Falha silenciosa (ex.: armazenamento cheio ou desabilitado)
    }
  }
}
