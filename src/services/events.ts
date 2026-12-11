import { EventEmitter } from "events";

export interface TransacaoEvent {
  id: number;
  tipo: "Renda" | "Gasto";
  categoria: string;
  valor: number;
  data: string;
}

export const EVENT_CRIADA = "transacao-criada";
export const EVENT_REMOVIDA = "transacao-removida";
export const EVENT_EDITADA = "transacao-editada";

export const transacaoEvento = new EventEmitter();
