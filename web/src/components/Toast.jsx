import { useEffect } from "react";

// Mensagem rápida no canto da tela ("Exame cadastrado com sucesso!")
// Some sozinha depois de alguns segundos.
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer); // limpa o timer se outra mensagem chegar antes
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status" onClick={onClose}>
      {toast.message}
    </div>
  );
}
