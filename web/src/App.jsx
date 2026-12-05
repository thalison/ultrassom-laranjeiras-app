import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CompleteExamModal from "./components/CompleteExamModal";
import ExamForm from "./components/ExamForm";
import ExamList from "./components/ExamList";
import PerformedList from "./components/PerformedList";
import Splash from "./components/Splash";
import Toast from "./components/Toast";
import logo from "./assets/logo.png";
import * as api from "./services/api";
import {
  formatDateBR,
  onlyDigits,
  toInputDate,
  toInputTime,
  todayISO,
} from "./utils/format";

// Converte um exame vindo da API para o formato que a tela usa:
// exam_date "2026-12-02T03:00:00.000Z" -> "2026-12-02"
// exam_time "14:30:00"                 -> "14:30"
function normalizeExam(exam) {
  return {
    ...exam,
    exam_date: toInputDate(exam.exam_date),
    exam_time: toInputTime(exam.exam_time),
  };
}

// Abas de período
const PERIODS = [
  { value: "upcoming", label: "Próximos" },
  { value: "today", label: "Hoje" },
  { value: "past", label: "Anteriores" },
  { value: "all", label: "Todos" },
];

export default function App() {
  // ----- ESTADO -----
  const [exams, setExams] = useState([]); // lista que veio da API
  const [loading, setLoading] = useState(true); // carregando a lista?
  const [loadError, setLoadError] = useState(""); // erro ao carregar a lista

  const [editingExam, setEditingExam] = useState(null); // exame em edição (null = cadastro)
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(""); // erro devolvido pela API no formulário
  const [deletingId, setDeletingId] = useState(null);

  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("upcoming");
  const [toast, setToast] = useState(null);
  const [showSplash, setShowSplash] = useState(true); // tela de abertura

  const [view, setView] = useState("agenda"); // aba atual: "agenda" | "realizados"
  const [completingExam, setCompletingExam] = useState(null); // exame na janela "realizado"
  const [completing, setCompleting] = useState(false);
  const [reopeningId, setReopeningId] = useState(null);

  const formRef = useRef(null);

  // ----- CARREGAR A LISTA (GET /exams) -----
  const loadExams = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await api.listExams();
      setExams(data.map(normalizeExam));
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Carrega uma vez quando a página abre
  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const closeToast = useCallback(() => setToast(null), []);
  const closeSplash = useCallback(() => setShowSplash(false), []);

  // ----- CADASTRAR OU ATUALIZAR (POST / PUT) -----
  // Retorna true/false para o formulário saber se deve limpar os campos
  async function handleSubmit(payload) {
    setSaving(true);
    setFormError("");
    try {
      if (editingExam) {
        const result = await api.updateExam(editingExam.id, payload);
        setToast({ type: "success", message: result.message });
        setEditingExam(null);
      } else {
        const result = await api.createExam(payload);
        setToast({ type: "success", message: result.message });
      }
      await loadExams(); // atualiza a lista com o que está no banco
      return true;
    } catch (error) {
      // Ex.: "Horário já está ocupado" — mensagem que vem do back-end
      setFormError(error.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  // ----- EDITAR (GET /exams/:id) -----
  async function handleEdit(exam) {
    setFormError("");
    try {
      // Buscamos o exame atualizado no servidor antes de editar
      const fresh = await api.getExam(exam.id);
      setEditingExam(normalizeExam(fresh));
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      setToast({ type: "error", message: error.message });
      loadExams(); // se o exame não existe mais, recarrega a lista
    }
  }

  function handleCancelEdit() {
    setEditingExam(null);
    setFormError("");
  }

  // ----- EXCLUIR (DELETE /exams/:id) -----
  async function handleDelete(exam) {
    const confirmed = window.confirm(
      `Excluir o exame de ${exam.patient_name} em ${formatDateBR(exam.exam_date)} às ${exam.exam_time}?`,
    );
    if (!confirmed) return;

    setDeletingId(exam.id);
    try {
      const result = await api.deleteExam(exam.id);
      setToast({ type: "success", message: result.message });
      if (editingExam?.id === exam.id) setEditingExam(null);
      // Removemos da tela sem precisar buscar tudo de novo
      setExams((current) => current.filter((item) => item.id !== exam.id));
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setDeletingId(null);
    }
  }

  // ----- MARCAR COMO REALIZADO -----
  async function handleConfirmComplete(payment) {
    setCompleting(true);
    try {
      const result = await api.completeExam(completingExam.id, payment);
      setToast({ type: "success", message: result.message });
      if (editingExam?.id === completingExam.id) setEditingExam(null);
      setCompletingExam(null);
      await loadExams(); // o exame sai da Agenda e aparece em Realizados
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setCompleting(false);
    }
  }

  // ----- LEMBRETE PELO WHATSAPP -----
  // O link abre o WhatsApp; aqui só registramos que o lembrete foi enviado
  async function handleReminder(exam) {
    try {
      const updated = await api.markReminderSent(exam.id);
      setExams((current) => current.map((item) => (item.id === exam.id ? normalizeExam(updated) : item)));
    } catch (error) {
      setToast({ type: "error", message: error.message });
    }
  }

  // ----- DESFAZER "REALIZADO" (volta para a Agenda) -----
  async function handleReopen(exam) {
    const confirmed = window.confirm(
      `Desfazer o exame realizado de ${exam.patient_name}? Ele volta para a agenda e o valor é apagado.`,
    );
    if (!confirmed) return;

    setReopeningId(exam.id);
    try {
      const result = await api.reopenExam(exam.id);
      setToast({ type: "success", message: result.message });
      await loadExams();
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setReopeningId(null);
    }
  }

  // ----- FILTROS -----
  // useMemo: só recalcula quando a lista ou os filtros mudam
  const today = todayISO();

  // Separa os exames: agendados ficam na Agenda, realizados vão para a outra aba
  // (exames antigos, sem "status", contam como agendados)
  const scheduled = useMemo(
    () => exams.filter((exam) => exam.status !== "realizado"),
    [exams],
  );
  const performed = useMemo(
    () => exams.filter((exam) => exam.status === "realizado"),
    [exams],
  );

  const visibleExams = useMemo(() => {
    const term = search.trim().toLowerCase();
    const termDigits = onlyDigits(search);

    const filtered = scheduled.filter((exam) => {
      if (period === "upcoming" && exam.exam_date < today) return false;
      if (period === "today" && exam.exam_date !== today) return false;
      if (period === "past" && exam.exam_date >= today) return false;

      if (!term) return true;
      return (
        exam.patient_name.toLowerCase().includes(term) ||
        exam.exam_name.toLowerCase().includes(term) ||
        (termDigits.length >= 3 && exam.phone.includes(termDigits))
      );
    });

    // Ordena por data e horário ("YYYY-MM-DD HH:MM" ordena certo como texto)
    const key = (exam) => `${exam.exam_date} ${exam.exam_time}`;
    filtered.sort((a, b) => key(a).localeCompare(key(b)));

    // Nos anteriores, o mais recente aparece primeiro
    return period === "past" ? filtered.reverse() : filtered;
  }, [scheduled, search, period, today]);

  // Números do topo
  const stats = useMemo(
    () => ({
      today: scheduled.filter((exam) => exam.exam_date === today).length,
      upcoming: scheduled.filter((exam) => exam.exam_date >= today).length,
      performedToday: performed.filter((exam) => exam.exam_date === today)
        .length,
    }),
    [scheduled, performed, today],
  );

  // ----- TELA -----
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          {/* A logo fica em src/assets/logo.png e é embutida no app */}
          <img className="logo" src={logo} alt="Ultrassom Laranjeiras" />
          <div className="brand-text">
            <h1>Agenda de exames</h1>
            <p>Ultrassom Laranjeiras</p>
          </div>
        </div>

        <div className="stats">
          <Stat label="Agenda hoje" value={stats.today} />
          <Stat label="Próximos" value={stats.upcoming} />
          <Stat label="Feitos hoje" value={stats.performedToday} />
        </div>
      </header>

      {/* ABAS PRINCIPAIS */}
      <nav className="main-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={view === "agenda"}
          className={`main-tab ${view === "agenda" ? "is-active" : ""}`}
          onClick={() => setView("agenda")}
        >
          Agenda
          <span className="main-tab-count">{scheduled.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "realizados"}
          className={`main-tab ${view === "realizados" ? "is-active" : ""}`}
          onClick={() => setView("realizados")}
        >
          Realizados
          <span className="main-tab-count">{performed.length}</span>
        </button>
      </nav>

      {view === "realizados" ? (
        <main className="layout layout-single">
          <PerformedList
            exams={performed}
            reopeningId={reopeningId}
            onReopen={handleReopen}
          />
        </main>
      ) : (
        <main className="layout">
          <aside ref={formRef} className="sidebar">
            <ExamForm
              key={editingExam?.id ?? "novo"}
              exam={editingExam}
              exams={exams}
              onSubmit={handleSubmit}
              onCancel={handleCancelEdit}
              saving={saving}
              serverError={formError}
            />
          </aside>

          <section className="card content">
            <div className="toolbar">
              <div className="tabs" role="tablist">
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

              <input
                className="search"
                type="search"
                placeholder="Buscar paciente, exame ou telefone"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            {loadError ? (
              <div className="empty is-error">
                <p>{loadError}</p>
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={loadExams}
                >
                  Tentar novamente
                </button>
              </div>
            ) : loading && exams.length === 0 ? (
              <div className="empty">
                <p>Carregando exames...</p>
              </div>
            ) : (
              <ExamList
                exams={visibleExams}
                selectedId={editingExam?.id}
                deletingId={deletingId}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onComplete={setCompletingExam}
              onReminder={handleReminder}
              />
            )}
          </section>
        </main>
      )}

      {completingExam && (
        <CompleteExamModal
          exam={completingExam}
          onConfirm={handleConfirmComplete}
          onClose={() => setCompletingExam(null)}
          saving={completing}
        />
      )}

      <Toast toast={toast} onClose={closeToast} />

      {showSplash && <Splash onFinish={closeSplash} />}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
