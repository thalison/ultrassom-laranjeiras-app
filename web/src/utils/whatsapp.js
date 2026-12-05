// ============================================================
// LEMBRETE PELO WHATSAPP
//
// Monta a mensagem de confirmação e o link que abre a conversa
// com o paciente no WhatsApp (o envio é feito pela própria pessoa,
// no WhatsApp: o app só deixa a mensagem pronta).
// ============================================================

import { todayISO } from "./format";

const CLINIC_NAME = "Ultrassom Laranjeiras";

// Texto da mensagem. Para mudar, edite só esta função.
// *texto* fica em negrito no WhatsApp.
function messageTemplate({ firstName, examName, when, time }) {
  return [
    `Olá, ${firstName}! Tudo bem?`,
    ``,
    `Aqui é da clínica ${CLINIC_NAME}. Passando para lembrar do seu exame *${examName}*, ${when} às *${time}*.`,
    ``,
    `Pode confirmar sua presença respondendo esta mensagem? Obrigado!`,
  ].join("\n");
}

// "maria da silva" -> "Maria"
function firstNameOf(fullName) {
  const first = String(fullName || "").trim().split(/\s+/)[0] || "";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

// Diferença em dias entre duas datas "YYYY-MM-DD"
function daysBetween(fromISO, toISO) {
  const [y1, m1, d1] = fromISO.split("-").map(Number);
  const [y2, m2, d2] = toISO.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

// "2026-12-10" -> "hoje" | "amanhã" | "na quarta-feira (10/12)" | "no dia 10/12/2026"
export function describeWhen(examDateISO, todayIso = todayISO()) {
  const diff = daysBetween(todayIso, examDateISO);
  const [year, month, day] = examDateISO.split("-");

  if (diff === 0) return "hoje";
  if (diff === 1) return "amanhã";

  if (diff > 1 && diff < 7) {
    const weekday = new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString("pt-BR", {
      weekday: "long",
    });
    // "no sábado", "no domingo", mas "na segunda-feira"
    const article = weekday === "sábado" || weekday === "domingo" ? "no" : "na";
    return `${article} ${weekday} (${day}/${month})`;
  }

  return `no dia ${day}/${month}/${year}`;
}

export function buildReminderMessage(exam, todayIso = todayISO()) {
  return messageTemplate({
    firstName: firstNameOf(exam.patient_name),
    examName: exam.exam_name,
    when: describeWhen(exam.exam_date, todayIso),
    time: exam.exam_time,
  });
}

// Link oficial do WhatsApp: https://wa.me/<DDI+DDD+número>?text=<mensagem>
// O telefone fica salvo com DDD e sem o 55 do Brasil, então acrescentamos aqui.
export function whatsappLink(exam, todayIso = todayISO()) {
  const digits = String(exam.phone || "").replace(/\D/g, "");
  const text = encodeURIComponent(buildReminderMessage(exam, todayIso));
  return `https://wa.me/55${digits}?text=${text}`;
}
