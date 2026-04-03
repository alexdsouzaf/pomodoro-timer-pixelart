/**
 * app/api/timer/route.ts  —  Rota de API do Next.js (Route Handler)
 *
 * No Next.js App Router, qualquer arquivo chamado "route.ts" dentro de
 * app/api/ define um endpoint HTTP. O nome das funções exportadas
 * (GET, POST, PUT, DELETE…) mapeia diretamente para o método HTTP.
 *
 * Esta rota expõe:
 *   GET  /api/timer  → retorna as configurações padrão do timer
 *   POST /api/timer  → recebe e valida configurações personalizadas
 *
 * Separar a lógica de negócio aqui (backend) do componente React (frontend)
 * permite, futuramente, substituir este endpoint por uma API externa
 * (ex.: ASP.NET Core) sem tocar no código da interface.
 */

import { NextResponse } from "next/server";

/**
 * Configurações padrão usadas como fallback quando o cliente não envia
 * um valor ou envia um valor inválido.
 */
const DEFAULT_SETTINGS = {
  workMinutes: 25,       // ciclo padrão do método Pomodoro
  breakMinutes: 5,       // descanso curto padrão
  longBreakMinutes: 15,  // pausa longa padrão
};

/**
 * GET /api/timer
 *
 * Retorna as configurações padrão do timer em formato JSON.
 * NextResponse.json() serializa o objeto e define Content-Type: application/json.
 *
 * Exemplo de resposta:
 *   { "workMinutes": 25, "breakMinutes": 5 }
 */
export async function GET() {
  return NextResponse.json(DEFAULT_SETTINGS);
}

/**
 * POST /api/timer
 *
 * Recebe um corpo JSON com campos opcionais workMinutes e breakMinutes,
 * valida cada campo e retorna os valores sanitizados (dentro dos limites).
 *
 * Fluxo de validação:
 *   1. Tenta parsear o JSON do corpo da requisição
 *   2. Verifica se o corpo é um objeto
 *   3. Converte cada campo para número e rejeita se não for finito
 *   4. Aplica Math.max/min para garantir que os valores fiquem nos limites
 *
 * Exemplo de requisição:
 *   POST /api/timer
 *   { "breakMinutes": 10 }
 *
 * Exemplo de resposta:
 *   { "workMinutes": 25, "breakMinutes": 10 }
 */
export async function POST(request: Request) {
  // Tenta fazer o parse do JSON. Se o corpo não for JSON válido, retorna 400.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // O corpo deve ser um objeto (não null, não array, não primitivo)
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Extrai os campos com type assertion segura
  const { breakMinutes: rawBreak, workMinutes: rawWork, longBreakMinutes: rawLongBreak } = body as Record<string, unknown>;

  // Converte para número (Number("abc") retorna NaN, o que é rejeitado adiante)
  const parsedBreak = Number(rawBreak);
  const parsedWork = Number(rawWork);
  const parsedLongBreak = Number(rawLongBreak);

  // Number.isFinite rejeita NaN e Infinity, mas aceita inteiros e decimais normais
  if (!Number.isFinite(parsedBreak) && rawBreak !== undefined) {
    return NextResponse.json({ error: "breakMinutes must be a number" }, { status: 400 });
  }
  if (!Number.isFinite(parsedWork) && rawWork !== undefined) {
    return NextResponse.json({ error: "workMinutes must be a number" }, { status: 400 });
  }
  if (!Number.isFinite(parsedLongBreak) && rawLongBreak !== undefined) {
    return NextResponse.json({ error: "longBreakMinutes must be a number" }, { status: 400 });
  }

  // Aplica os valores recebidos ou usa o padrão. Limita ao intervalo permitido.
  const breakMinutes = Number.isFinite(parsedBreak)
    ? Math.max(1, Math.min(60, parsedBreak))    // descanso: 1 a 60 minutos
    : DEFAULT_SETTINGS.breakMinutes;

  const workMinutes = Number.isFinite(parsedWork)
    ? Math.max(1, Math.min(120, parsedWork))    // foco: 1 a 120 minutos
    : DEFAULT_SETTINGS.workMinutes;

  const longBreakMinutes = Number.isFinite(parsedLongBreak)
    ? Math.max(1, Math.min(60, parsedLongBreak)) // pausa longa: 1 a 60 minutos
    : DEFAULT_SETTINGS.longBreakMinutes;

  return NextResponse.json({ workMinutes, breakMinutes, longBreakMinutes });
}
