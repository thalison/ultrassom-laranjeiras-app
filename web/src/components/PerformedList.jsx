import { useMemo, useState } from "react";
import { PAYMENT_METHODS } from "../services/api";
import {
  formatDateLong,
  formatMoney,
  onlyDigits,
  todayISO,
} from "../utils/format";

// Períodos da aba Realizados (pela data do exame)
const PERIODS = [
  { value: "today", label: "Hoje" },
  { value: "week", label: "7 dias" },
  { value: "month", label: "Este mês" },
  { value: "all", label: "Todos" },
];

const PAYMENT_FILTERS = [
  { value: "all", label: "Todas" },
  ...Object.entries(PAYMENT_METHODS).map(([value, label]) => ({
    value,
    label,
  })),
];

// "YYYY-MM-DD" de N dias atrás
function daysAgoISO(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// ABA "REALIZADOS"
//
// PROPS
// - exams: somente os exames com status "realizado"
// - reopeningId: id do exame sendo devolvido para a agenda
// - onReopen(exam): desfaz o "realizado"
export default function PerformedList({ exams, reopeningId, onReopen }) {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("today");
  const [payment, setPayment] = useState("all");

  const today = todayISO();

  // Aplica busca e filtros, do mais recente para o mais antigo
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const termDigits = onlyDigits(search);
    const weekStart = daysAgoISO(6);
    const monthStart = `${today.slice(0, 7)}-01`;

    return exams
      .filter((exam) => {
        if (period === "today" && exam.exam_date !== today) return false;
        if (
          period === "week" &&
          (exam.exam_date < weekStart || exam.exam_date > today)
        )
          return false;
        if (
          period === "month" &&
          (exam.exam_date < monthStart || exam.exam_date > today)
        )
          return false;
        if (payment !== "all" && exam.payment_method !== payment) return false;

        if (!term) return true;
        return (
          exam.patient_name.toLowerCase().includes(term) ||
          exam.exam_name.toLowerCase().includes(term) ||
          (termDigits.length >= 3 && exam.phone.includes(termDigits))
        );
      })
      .sort((a, b) =>
        `${b.exam_date} ${b.exam_time}`.localeCompare(
          `${a.exam_date} ${a.exam_time}`,
        ),
      );
  }, [exams, search, period, payment, today]);

  // Totais do que está na tela (respeitam os filtros)
  const totals = useMemo(() => {
    const sum = (list) =>
      list.reduce((acc, exam) => acc + (exam.price_cents || 0), 0);
    return {
      count: visible.length,
      total: sum(visible),
      dinheiro: sum(
        visible.filter((exam) => exam.payment_method === "dinheiro"),
      ),
      pix: sum(visible.filter((exam) => exam.payment_method === "pix")),
    };
  }, [visible]);

  // Agrupa por data
  const groups = visible.reduce((acc, exam) => {
    (acc[exam.exam_date] ||= []).push(exam);
    return acc;
  }, {});

  return (
    <section className="card content">
      <div className="toolbar toolbar-stack">
        <input
          className="search"
          type="search"
          placeholder="Buscar paciente, exame ou telefone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="filters">
          <div className="tabs" role="tablist" aria-label="Período">
            {PERIODS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={period === item.value}
                className={`tab ${period === item.value ? "is-active" : ""}`}
                onClick={() => setPeriod(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="tabs" role="tablist" aria-label="Forma de pagamento">
            {PAYMENT_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={payment === item.value}
                className={`tab ${payment === item.value ? "is-active" : ""}`}
                onClick={() => setPayment(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="summary">
        <div className="summary-item summary-main">
          <span>Total recebido</span>
          <strong>{formatMoney(totals.total)}</strong>
          <small>
            {totals.count} {totals.count === 1 ? "exame" : "exames"}
          </small>
        </div>
        <div className="summary-item">
          <span>Dinheiro</span>
          <strong>{formatMoney(totals.dinheiro)}</strong>
        </div>
        <div className="summary-item">
          <span>Pix</span>
          <strong>{formatMoney(totals.pix)}</strong>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <p>Nenhum exame realizado encontrado.</p>
          <span>
            Marque exames como realizados na Agenda ou ajuste os filtros.
          </span>
        </div>
      ) : (
        <div className="groups">
          {Object.entries(groups).map(([date, items]) => (
            <section key={date} className="group">
              <h3 className="group-title">
                {date === today && <span className="today-pill">Hoje</span>}
                {formatDateLong(date)}
                <span className="group-count">
                  {formatMoney(
                    items.reduce((acc, exam) => acc + exam.price_cents, 0),
                  )}
                </span>
              </h3>

              <ul className="exam-list">
                {items.map((exam) => (
                  <li key={exam.id} className="exam-item performed-item">
                    <time className="exam-time">{exam.exam_time}</time>

                    <div className="exam-info">
                      <strong>{exam.patient_name}</strong>
                      <span>{exam.exam_name}</span>
                    </div>

                    <div className="performed-value">
                      <strong>{formatMoney(exam.price_cents)}</strong>
                      <span className={`pay-badge pay-${exam.payment_method}`}>
                        {PAYMENT_METHODS[exam.payment_method]}
                      </span>
                    </div>

                    <div className="exam-actions">
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => onReopen(exam)}
                        disabled={reopeningId === exam.id}
                      >
                        {reopeningId === exam.id ? "Desfazendo..." : "Desfazer"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
