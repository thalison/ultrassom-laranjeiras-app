import { useEffect, useState } from "react";
import logo from "../assets/logo.png";

// Versão exibida no rodapé da abertura (mude aqui a cada versão nova)
export const APP_VERSION = "1.2";

// Tempos da animação (em milissegundos)
const SHOW_TIME = 2200; // quanto tempo a abertura fica na tela
const FADE_OUT_TIME = 500; // duração do sumiço no final (igual ao CSS)

// TELA DE ABERTURA
// 1. A logo aparece em fade (animação no CSS: .splash-logo)
// 2. Depois de SHOW_TIME, a tela inteira some em fade
// 3. Ao terminar, avisa o App (onFinish) para remover a abertura
// Tocar na tela pula a animação.
export default function Splash({ onFinish }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLeaving(true), SHOW_TIME);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onFinish, FADE_OUT_TIME);
    return () => clearTimeout(timer);
  }, [leaving, onFinish]);

  return (
    <div className={`splash ${leaving ? "is-leaving" : ""}`} onClick={() => setLeaving(true)} aria-hidden="true">
      <img className="splash-logo" src={logo} alt="" />

      <footer className="splash-footer">
        <span>App v{APP_VERSION}</span>
        <span>Desenvolvido por Thalison Pelegrini</span>
      </footer>
    </div>
  );
}
