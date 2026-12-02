import { useRef, useState } from "react";
import { formatDateBR, formatPhone, maskDateBR, onlyDigits, parseDateBR, todayISO } from "../utils/format";

// Formulário vazio (usado no cadastro e para limpar a tela)
const EMPTY_FORM = {
  patient_name: "",
  phone: "",
  exam_name: "",
  exam_date: "", // na tela fica "dd/mm/aaaa"; convertemos ao enviar
  exam_time: "",
};

// HORÁRIOS DE ATENDIMENTO
// Os exames são agendados de 30 em 30 minutos.
// Para mudar o expediente, altere só estas três linhas.
const FIRST_SLOT = "07:00"; // primeiro horário do dia
const LAST_SLOT = "18:00"; // último horário do dia
const SLOT_MINUTES = 30; // intervalo entre os exames

// Gera a lista ["07:00", "07:30", "08:00", ..., "18:00"]
function buildTimeSlots() {
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };
  const toTime = (total) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

  const slots = [];
  for (let m = toMinutes(FIRST_SLOT); m <= toMinutes(LAST_SLOT); m += SLOT_MINUTES) {
    slots.push(toTime(m));
  }
  return slots;
}

const TIME_SLOTS = buildTimeSlots();

// Exames oferecidos pela clínica (aparecem no select)
const EXAM_OPTIONS = [
  "US Obstétrico",
  "US Obstétrico com Doppler",
  "US Morfológico 1° trimestre",
  "US Morfológico 2° trimestre",
  "US Endovaginal",
  "US Mamária",
  "US Tireoide",
  "US Abdômen total",
  "US Vias urinárias",
  "US Próstata",
  "US Pernas (venoso)",
  "US Pernas (arterial)",
];

// Mesmas regras do back-end, para avisar o usuário antes de enviar.
// (O back-end continua validando: isto aqui é só conforto para quem usa.)
function validate(form, isEditing, bookedTimes) {
  const errors = {};

  if (!form.patient_name.trim()) errors.patient_name = "Informe o nome do paciente.";

  const phoneDigits = onlyDigits(form.phone);
  if (!phoneDigits) errors.phone = "Informe o telefone.";
  else if (phoneDigits.length < 10) errors.phone = "Telefone com DDD: 10 ou 11 números.";

  if (!form.exam_name) errors.exam_name = "Selecione o exame.";

  const isoDate = parseDateBR(form.exam_date);
  if (!form.exam_date) errors.exam_date = "Informe a data.";
  else if (!isoDate) errors.exam_date = "Data inválida. Use dd/mm/aaaa.";
  else if (!isEditing && isoDate < todayISO()) errors.exam_date = "A data já passou.";

  if (!form.exam_time) errors.exam_time = "Escolha o horário.";
  else if (bookedTimes.has(form.exam_time)) errors.exam_time = "Horário já está ocupado.";

  return errors;
}

// PROPS
// - exam: exame sendo editado (ou null para cadastro)
// - onSubmit(dados): função do App que chama a API
// - onCancel(): sai do modo de edição
// - saving: true enquanto a requisição está em andamento
// - serverError: mensagem de erro que veio da API
//
// Repare que no App.jsx o formulário recebe key={editingExam?.id ?? "novo"}.
// Quando a key muda, o React recria o componente do zero, e o useState abaixo
// já começa com os dados do exame escolhido. Por isso não precisamos de useEffect.
// - exams: todos os exames já cadastrados (para marcar os horários ocupados)
export default function ExamForm({ exam, exams = [], onSubmit, onCancel, saving, serverError }) {
  const [form, setForm] = useState(() =>
    exam
      ? {
          patient_name: exam.patient_name,
          phone: formatPhone(exam.phone),
          exam_name: exam.exam_name,
          exam_date: formatDateBR(exam.exam_date), // "2026-12-02" -> "02/12/2026"
          exam_time: exam.exam_time,
        }
      : EMPTY_FORM,
  );
  const [errors, setErrors] = useState({});

  // Referência ao <input type="date"> escondido, usado só para abrir o calendário
  const pickerRef = useRef(null);

  const isEditing = Boolean(exam);

  // Se um exame antigo tiver um nome que não está na lista,
  // mostramos ele também no select para não perder a informação.
  const options =
    exam && exam.exam_name && !EXAM_OPTIONS.includes(exam.exam_name)
      ? [exam.exam_name, ...EXAM_OPTIONS]
      : EXAM_OPTIONS;

  // O mesmo vale para o horário: um exame antigo às 14:45 continua aparecendo
  const timeOptions =
    exam && exam.exam_time && !TIME_SLOTS.includes(exam.exam_time)
      ? [...TIME_SLOTS, exam.exam_time].sort()
      : TIME_SLOTS;

  // Horários já ocupados na data digitada (sem contar o próprio exame em edição)
  const selectedDate = parseDateBR(form.exam_date);
  const bookedTimes = new Set(
    exams
      .filter((item) => item.exam_date === selectedDate && item.id !== exam?.id)
      .map((item) => item.exam_time),
  );

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    // Ao corrigir um campo, some o erro dele
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  // Um único handler para os campos, usando o atributo "name" do input
  function handleChange(event) {
    const { name, value } = event.target;

    if (name === "phone") updateField(name, formatPhone(value));
    else if (name === "exam_date") updateField(name, maskDateBR(value));
    else updateField(name, value);
  }

  // Botão do calendário: abre o seletor de data nativo do navegador
  function openCalendar() {
    const picker = pickerRef.current;
    if (!picker) return;
    picker.value = parseDateBR(form.exam_date) || "";
    try {
      picker.showPicker();
    } catch {
      picker.focus();
    }
  }

  // Data escolhida no calendário ("2026-12-02") -> campo de texto ("02/12/2026")
  function handlePickDate(event) {
    if (event.target.value) updateField("exam_date", formatDateBR(event.target.value));
  }

  async function handleSubmit(event) {
    event.preventDefault(); // impede o recarregamento da página

    const validationErrors = validate(form, isEditing, bookedTimes);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Montamos o objeto exatamente como a API espera
    const payload = {
      patient_name: form.patient_name.trim(),
      phone: onlyDigits(form.phone), // a API quer só números
      exam_name: form.exam_name,
      exam_date: parseDateBR(form.exam_date), // "02/12/2026" -> "2026-12-02"
      exam_time: form.exam_time, // "HH:MM"
    };

    const success = await onSubmit(payload);

    // Depois de cadastrar com sucesso, limpamos o formulário
    if (success && !isEditing) setForm(EMPTY_FORM);
  }

  return (
    <form className={`card form ${isEditing ? "is-editing" : ""}`} onSubmit={handleSubmit} noValidate>
      <div className="card-header">
        <h2>{isEditing ? "Editar exame" : "Novo exame"}</h2>
        {isEditing && <span className="badge">#{exam.id}</span>}
      </div>

      <Field label="Nome do paciente" error={errors.patient_name}>
        <input
          name="patient_name"
          value={form.patient_name}
          onChange={handleChange}
          placeholder="Ex.: João da Silva"
          autoComplete="off"
        />
      </Field>

      <Field label="Telefone" error={errors.phone}>
        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="(27) 99999-9999"
          inputMode="numeric"
        />
      </Field>

      <Field label="Exame" error={errors.exam_name}>
        <select
          name="exam_name"
          value={form.exam_name}
          onChange={handleChange}
          className={form.exam_name ? "" : "is-placeholder"}
        >
          <option value="" disabled>
            Selecione o exame
          </option>
          {options.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </Field>

      <div className="row">
        <Field label="Data" error={errors.exam_date}>
          <div className="date-input">
            <input
              name="exam_date"
              value={form.exam_date}
              onChange={handleChange}
              placeholder="dd/mm/aaaa"
              inputMode="numeric"
              maxLength={10}
              autoComplete="off"
            />
            <button type="button" className="date-button" onClick={openCalendar} aria-label="Abrir calendário">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
                <path d="M3.5 10h17M8 3v4M16 3v4" />
              </svg>
            </button>
            {/* Input escondido: só serve para abrir o calendário do navegador */}
            <input
              ref={pickerRef}
              type="date"
              className="date-picker-hidden"
              tabIndex={-1}
              aria-hidden="true"
              min={isEditing ? undefined : todayISO()}
              onChange={handlePickDate}
            />
          </div>
        </Field>

        <Field label="Horário" error={errors.exam_time}>
          <select
            name="exam_time"
            value={form.exam_time}
            onChange={handleChange}
            className={form.exam_time ? "" : "is-placeholder"}
          >
            <option value="" disabled>
              --:--
            </option>
            {timeOptions.map((time) => (
              <option key={time} value={time} disabled={bookedTimes.has(time)}>
                {bookedTimes.has(time) ? `${time} (ocupado)` : time}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {serverError && (
        <p className="alert" role="alert">
          {serverError}
        </p>
      )}

      <div className="actions">
        {isEditing && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Salvando..." : isEditing ? "Salvar alterações" : "Cadastrar exame"}
        </button>
      </div>
    </form>
  );
}

// Componente pequeno para não repetir label + mensagem de erro em todo campo.
// É uma <div> (e não <label>) porque o campo de data tem um botão dentro.
function Field({ label, error, children }) {
  return (
    <div className={`field ${error ? "has-error" : ""}`}>
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
