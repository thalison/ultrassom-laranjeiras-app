import { formatDateBR, formatDateLong, formatPhone, todayISO } from "../utils/format";
import { whatsappLink } from "../utils/whatsapp";

// "Lembrete enviado às 10:32" (hoje) ou "Lembrete enviado em 03/12"
function reminderLabel(sentAt) {
  const sent = new Date(sentAt);
  const pad = (n) => String(n).padStart(2, "0");
  const sentISO = `${sent.getFullYear()}-${pad(sent.getMonth() + 1)}-${pad(sent.getDate())}`;
  return sentISO === todayISO()
    ? `Lembrete enviado às ${pad(sent.getHours())}:${pad(sent.getMinutes())}`
    : `Lembrete enviado em ${formatDateBR(sentISO).slice(0, 5)}`;
}

// PROPS
// - exams: lista já filtrada e ordenada (vem do App)
// - selectedId: id do exame em edição (para destacar a linha)
// - deletingId: id do exame sendo excluído (para desabilitar o botão)
// - onEdit(exam) / onDelete(exam)
// - onComplete(exam): abre a janela "Marcar como realizado"
// - onReminder(exam): registra que o lembrete pelo WhatsApp foi aberto
export default function ExamList({ exams, selectedId, deletingId, onEdit, onDelete, onComplete, onReminder }) {
  if (exams.length === 0) {
    return (
      <div className="empty">
        <p>Nenhum exame encontrado.</p>
        <span>Cadastre um exame ou ajuste os filtros.</span>
      </div>
    );
  }

  // Agrupamos os exames por data: { "2026-12-02": [exame, exame], ... }
  const groups = exams.reduce((acc, exam) => {
    (acc[exam.exam_date] ||= []).push(exam);
    return acc;
  }, {});

  const today = todayISO();

  return (
    <div className="groups">
      {Object.entries(groups).map(([date, items]) => (
        <section key={date} className="group">
          <h3 className={`group-title ${date === today ? "is-today" : ""} ${date < today ? "is-past" : ""}`}>
            {date === today && <span className="today-pill">Hoje</span>}
            {formatDateLong(date)}
            <span className="group-count">
              {items.length} {items.length === 1 ? "exame" : "exames"}
            </span>
          </h3>

          <ul className="exam-list">
            {items.map((exam) => (
              <li
                key={exam.id}
                className={`exam-item ${exam.id === selectedId ? "is-selected" : ""} ${date < today ? "is-past" : ""}`}
              >
                <time className="exam-time">{exam.exam_time}</time>

                <div className="exam-info">
                  <strong>{exam.patient_name}</strong>
                  <span>{exam.exam_name}</span>
                </div>

                <div className="exam-contact">
                  <a className="exam-phone" href={`tel:${exam.phone}`}>
                    {formatPhone(exam.phone)}
                  </a>

                  {/* Lembrete só faz sentido para exames de hoje em diante */}
                  {date >= today && (
                    <>
                      <a
                        className={`wa-btn ${exam.reminder_sent_at ? "is-sent" : ""}`}
                        href={whatsappLink(exam)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onReminder(exam)}
                      >
                        <WhatsAppIcon />
                        {exam.reminder_sent_at ? "Reenviar" : "Lembrete"}
                      </a>
                      {exam.reminder_sent_at && (
                        <span className="wa-sent">✓ {reminderLabel(exam.reminder_sent_at)}</span>
                      )}
                    </>
                  )}
                </div>

                <div className="exam-actions">
                  <button type="button" className="btn btn-small btn-primary" onClick={() => onComplete(exam)}>
                    ✓ Realizado
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => onEdit(exam)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => onDelete(exam)}
                    disabled={deletingId === exam.id}
                  >
                    {deletingId === exam.id ? "Excluindo..." : "Excluir"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// Ícone do WhatsApp (desenho simples, para não depender de imagem externa)
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2Z" />
      <path d="M9 8.3c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.1.3 0 .5.6 1 1.4 1.8 2.4 2.3.2.1.4.1.5 0l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.3.3.3.5 0 .5-.2 1.2-.7 1.5-.5.4-1.4.6-2.7.1-1.5-.6-3.4-2.2-4.3-4-.6-1.3-.5-2.4-.1-3.2Z" />
    </svg>
  );
}
