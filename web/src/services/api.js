// ============================================================
// "API" LOCAL — VERSÃO DO APP
//
// No app, não existe servidor: os exames ficam guardados no
// próprio celular (localStorage do WebView).
//
// As funções têm o MESMO nome e o MESMO formato de resposta da
// API Node (listExams, getExam, createExam, updateExam, deleteExam).
// Por isso os componentes (App, ExamForm, ExamList) não mudaram nada.
//
// As validações e mensagens são as mesmas do examController.js.
// ============================================================

const STORAGE_KEY = "ultrassom-laranjeiras:exams";

// ----- leitura e gravação no armazenamento do celular -----
function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(exams) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
  } catch {
    throw new Error("Não foi possível salvar no celular. Verifique o espaço livre.");
  }
}

// Simula a resposta assíncrona de uma API (os componentes usam await)
const respond = (data) => Promise.resolve(JSON.parse(JSON.stringify(data)));
const fail = (message) => Promise.reject(new Error(message));

// ----- mesmas validações do back-end -----
function validateId(id) {
  const idNumber = Number(id);
  return Number.isInteger(idNumber) && idNumber > 0 ? idNumber : null;
}

function validateExamData({ patient_name, phone, exam_name, exam_date, exam_time }) {
  if (
    !patient_name?.trim() ||
    !phone?.trim() ||
    !exam_name?.trim() ||
    !exam_date?.trim() ||
    !exam_time?.trim()
  ) {
    return "Todos os campos são obrigatórios";
  }

  if (!/^[0-9]{10,11}$/.test(phone.trim())) {
    return "Telefone inválido. Informe 10 ou 11 números.";
  }

  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(exam_time.trim())) {
    return "Horário inválido. Informe um horário entre 00:00 e 23:59.";
  }

  const cleanDate = exam_date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return "Data inválida. Use o formato YYYY-MM-DD.";
  }

  const date = new Date(cleanDate + "T00:00:00");
  const rebuilt = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
  if (rebuilt !== cleanDate) return "Data inválida.";

  return {
    patient_name: patient_name.trim(),
    phone: phone.trim(),
    exam_name: exam_name.trim(),
    exam_date: cleanDate,
    exam_time: `${exam_time.trim()}:00`, // o MySQL guardava "14:30:00"
  };
}

// Regra de negócio: não pode haver dois exames na mesma data e horário
function isSlotTaken(exams, exam_date, exam_time, ignoreId = null) {
  return exams.some(
    (item) => item.exam_date === exam_date && item.exam_time === exam_time && item.id !== ignoreId,
  );
}

// ----- "rotas" -----

// GET /exams
export function listExams() {
  return respond(readAll());
}

// GET /exams/:id
export function getExam(id) {
  const idNumber = validateId(id);
  if (idNumber === null) return fail("ID inválido");

  const exam = readAll().find((item) => item.id === idNumber);
  return exam ? respond(exam) : fail("Exame não encontrado");
}

// POST /exams
export function createExam(data) {
  const result = validateExamData(data);
  if (typeof result === "string") return fail(result);

  const exams = readAll();
  if (isSlotTaken(exams, result.exam_date, result.exam_time)) {
    return fail("Horário já está ocupado");
  }

  // Equivalente ao AUTO_INCREMENT do MySQL
  const id = exams.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  exams.push({ id, ...result, status: "agendado", created_at: new Date().toISOString() });
  writeAll(exams);

  return respond({ message: "Exame cadastrado com sucesso!", id });
}

// PUT /exams/:id
export function updateExam(id, data) {
  const idNumber = validateId(id);
  if (idNumber === null) return fail("ID inválido");

  const result = validateExamData(data);
  if (typeof result === "string") return fail(result);

  const exams = readAll();
  const index = exams.findIndex((item) => item.id === idNumber);
  if (index === -1) return fail("Exame não encontrado");

  if (isSlotTaken(exams, result.exam_date, result.exam_time, idNumber)) {
    return fail("Horário já está ocupado");
  }

  // Se a data ou o horário mudou, o lembrete enviado antes ficou desatualizado
  const previous = exams[index];
  const rescheduled = previous.exam_date !== result.exam_date || previous.exam_time !== result.exam_time;

  exams[index] = { ...previous, ...result };
  if (rescheduled) delete exams[index].reminder_sent_at;
  writeAll(exams);

  return respond({ message: "Exame atualizado com sucesso!" });
}

// ----- EXAMES REALIZADOS -----
//
// Cada exame tem um "status":
//   "agendado"  -> aparece na Agenda (exames antigos, sem status, contam como agendados)
//   "realizado" -> sai da Agenda e vai para a aba Realizados, com:
//       price_cents     valor em CENTAVOS (15000 = R$ 150,00). Guardar em centavos
//                       evita erros de arredondamento do JavaScript (0.1 + 0.2 = 0.30000000000000004)
//       payment_method  "dinheiro" ou "pix"
//       performed_at    data/hora em que foi marcado como realizado

export const PAYMENT_METHODS = { dinheiro: "Dinheiro", pix: "Pix" };

// PATCH /exams/:id/realizado
export function completeExam(id, { price_cents, payment_method }) {
  const idNumber = validateId(id);
  if (idNumber === null) return fail("ID inválido");

  if (!Number.isInteger(price_cents) || price_cents <= 0) {
    return fail("Informe o valor do exame.");
  }
  if (!PAYMENT_METHODS[payment_method]) {
    return fail("Escolha a forma de pagamento.");
  }

  const exams = readAll();
  const exam = exams.find((item) => item.id === idNumber);
  if (!exam) return fail("Exame não encontrado");

  exam.status = "realizado";
  exam.price_cents = price_cents;
  exam.payment_method = payment_method;
  exam.performed_at = new Date().toISOString();
  writeAll(exams);

  return respond({ message: "Exame marcado como realizado!" });
}

// PATCH /exams/:id/lembrete — registra que o lembrete pelo WhatsApp foi enviado
export function markReminderSent(id) {
  const idNumber = validateId(id);
  if (idNumber === null) return fail("ID inválido");

  const exams = readAll();
  const exam = exams.find((item) => item.id === idNumber);
  if (!exam) return fail("Exame não encontrado");

  exam.reminder_sent_at = new Date().toISOString();
  writeAll(exams);

  return respond(exam);
}

// PATCH /exams/:id/agendado — desfaz o "realizado" e devolve o exame para a Agenda
export function reopenExam(id) {
  const idNumber = validateId(id);
  if (idNumber === null) return fail("ID inválido");

  const exams = readAll();
  const exam = exams.find((item) => item.id === idNumber);
  if (!exam) return fail("Exame não encontrado");

  exam.status = "agendado";
  delete exam.price_cents;
  delete exam.payment_method;
  delete exam.performed_at;
  writeAll(exams);

  return respond({ message: "Exame devolvido para a agenda." });
}

// DELETE /exams/:id
export function deleteExam(id) {
  const idNumber = validateId(id);
  if (idNumber === null) return fail("ID inválido");

  const exams = readAll();
  const remaining = exams.filter((item) => item.id !== idNumber);
  if (remaining.length === exams.length) return fail("Exame não encontrado");

  writeAll(remaining);
  return respond({ message: "Exame excluído com sucesso!" });
}
