import { useState } from "react";
import { PAYMENT_METHODS } from "../services/api";
import { formatDateBR, maskMoney, parseMoney } from "../utils/format";

// JANELA "MARCAR COMO REALIZADO"
//
// PROPS
// - exam: exame que está sendo finalizado
// - onConfirm({ price_cents, payment_method }): função do App que salva
// - onClose(): fecha a janela sem salvar
// - saving: true enquanto salva
export default function CompleteExamModal({ exam, onConfirm, onClose, saving }) {
  const [price, setPrice] = useState(""); // texto do campo: "150,00"
  const [payment, setPayment] = useState(""); // "dinheiro" | "pix"
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();

    const price_cents = parseMoney(price);
    const newErrors = {};
    if (price_cents <= 0) newErrors.price = "Informe o valor do exame.";
    if (!payment) newErrors.payment = "Escolha a forma de pagamento.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onConfirm({ price_cents, payment_method: payment });
  }

  return (
    // Clicar no fundo escuro fecha a janela
    <div className="modal-backdrop" onClick={saving ? undefined : onClose}>
      <form
        className="modal card"
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()} // clique dentro não fecha
        noValidate
      >
        <h2>Marcar como realizado</h2>

        <div className="modal-summary">
          <strong>{exam.patient_name}</strong>
          <span>{exam.exam_name}</span>
          <span>
            {formatDateBR(exam.exam_date)} às {exam.exam_time}
          </span>
        </div>

        <div className={`field ${errors.price ? "has-error" : ""}`}>
          <span className="field-label">Valor do exame</span>
          <div className="money-input">
            <span>R$</span>
            <input
              value={price}
              onChange={(event) => {
                setPrice(maskMoney(event.target.value));
                setErrors((current) => ({ ...current, price: undefined }));
              }}
              placeholder="0,00"
              inputMode="numeric"
              autoFocus
            />
          </div>
          {errors.price && <span className="field-error">{errors.price}</span>}
        </div>

        <div className={`field ${errors.payment ? "has-error" : ""}`}>
          <span className="field-label">Forma de pagamento</span>
          <div className="payment-options" role="radiogroup">
            {Object.entries(PAYMENT_METHODS).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={payment === value}
                className={`payment-option ${payment === value ? "is-selected" : ""}`}
                onClick={() => {
                  setPayment(value);
                  setErrors((current) => ({ ...current, payment: undefined }));
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {errors.payment && <span className="field-error">{errors.payment}</span>}
        </div>

        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Salvando..." : "Confirmar"}
          </button>
        </div>
      </form>
    </div>
  );
}
