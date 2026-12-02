// ============================================================
// FUNÇÕES DE FORMATAÇÃO
//
// A API e a tela "falam" formatos diferentes:
//   API  -> exam_date: "2026-12-02T03:00:00.000Z", exam_time: "14:30:00", phone: "27999999999"
//   Tela -> 02/12/2026, 14:30, (27) 99999-9999
// Estas funções fazem a conversão nos dois sentidos.
// ============================================================

// Data da API -> "YYYY-MM-DD" (formato do <input type="date"> e da API)
//
// Por que não usar só .slice(0, 10)?
// O mysql2 transforma a coluna DATE em um objeto Date à meia-noite do
// fuso do servidor. Em Brasília (UTC-3), 02/12 vira "2026-12-02T03:00:00.000Z".
// Lendo pelos componentes locais da data, voltamos para o dia certo.
export function toInputDate(value) {
  if (!value) return "";

  // Se já vier no formato "YYYY-MM-DD", não há o que converter
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// "YYYY-MM-DD" -> "02/12/2026"
export function formatDateBR(isoDate) {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

// Máscara enquanto o usuário digita: "02122026" -> "02/12/2026"
export function maskDateBR(value) {
  const digits = onlyDigits(value).slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

// "02/12/2026" -> "2026-12-02" (formato que a API espera)
// Retorna null se a data estiver incompleta ou não existir (ex.: 31/02/2026).
export function parseDateBR(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value || "");
  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  // Se o JavaScript "corrigiu" a data (31/02 vira 03/03), ela não existe
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

// "YYYY-MM-DD" -> "Quarta-feira, 2 de dezembro de 2026" (cabeçalho de cada dia)
export function formatDateLong(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const text = date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  // Só a primeira letra maiúscula: "Segunda-feira, 30 de novembro de 2026"
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "14:30:00" -> "14:30" (a API só aceita HH:MM no cadastro/edição)
export function toInputTime(value) {
  return value ? String(value).slice(0, 5) : "";
}

// Deixa só os números: "(27) 99999-9999" -> "27999999999"
export function onlyDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

// "27999999999" -> "(27) 99999-9999" | "2733334444" -> "(27) 3333-4444"
// Também funciona enquanto o usuário digita (número incompleto).
export function formatPhone(value) {
  const digits = onlyDigits(value).slice(0, 11);

  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

// ----- DINHEIRO (sempre em centavos) -----

// 15000 -> "R$ 150,00"
export function formatMoney(cents) {
  return ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Máscara do campo de valor, digitando como numa maquininha:
// "1" -> "0,01" | "15000" -> "150,00" | "123456" -> "1.234,56"
export function maskMoney(value) {
  const digits = onlyDigits(value).replace(/^0+/, "").slice(0, 9);
  if (!digits) return "";
  return (Number(digits) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// "1.234,56" -> 123456 (centavos)
export function parseMoney(value) {
  const digits = onlyDigits(value);
  return digits ? Number(digits) : 0;
}

// Data de hoje no formato "YYYY-MM-DD"
export function todayISO() {
  return toInputDate(new Date().toISOString());
}
