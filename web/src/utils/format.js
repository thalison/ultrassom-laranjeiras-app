// Data da API -> "YYYY-MM-DD".
// O mysql2 devolve DATE como meia-noite local em UTC ("...T03:00:00.000Z"),
// por isso a leitura é feita pelos componentes locais e não por slice(0, 10).
export function toInputDate(value) {
  if (!value) return "";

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

// "02122026" -> "02/12/2026"
export function maskDateBR(value) {
  const digits = onlyDigits(value).slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

// "02/12/2026" -> "2026-12-02"; null se incompleta ou inexistente (31/02)
export function parseDateBR(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value || "");
  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  // new Date(2026, 1, 31) vira 03/03: data inexistente
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

// "YYYY-MM-DD" -> "Quarta-feira, 2 de dezembro de 2026"
export function formatDateLong(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const text = date.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "14:30:00" -> "14:30"
export function toInputTime(value) {
  return value ? String(value).slice(0, 5) : "";
}

export function onlyDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

// "27999999999" -> "(27) 99999-9999"; também aplica a máscara parcial
export function formatPhone(value) {
  const digits = onlyDigits(value).slice(0, 11);

  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

// 15000 -> "R$ 150,00"
export function formatMoney(cents) {
  return ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Máscara estilo maquininha: "15000" -> "150,00"
export function maskMoney(value) {
  const digits = onlyDigits(value).replace(/^0+/, "").slice(0, 9);
  if (!digits) return "";
  return (Number(digits) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// "1.234,56" -> 123456
export function parseMoney(value) {
  const digits = onlyDigits(value);
  return digits ? Number(digits) : 0;
}

export function todayISO() {
  return toInputDate(new Date().toISOString());
}
