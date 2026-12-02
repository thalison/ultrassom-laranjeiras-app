import { formatDateLong, formatPhone, todayISO } from "../utils/format";

// PROPS
// - exams: lista já filtrada e ordenada (vem do App)
// - selectedId: id do exame em edição (para destacar a linha)
// - deletingId: id do exame sendo excluído (para desabilitar o botão)
// - onEdit(exam) / onDelete(exam)
// - onComplete(exam): abre a janela "Marcar como realizado"
export default function ExamList({ exams, selectedId, deletingId, onEdit, onDelete, onComplete }) {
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

                <a className="exam-phone" href={`tel:${exam.phone}`}>
                  {formatPhone(exam.phone)}
                </a>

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
