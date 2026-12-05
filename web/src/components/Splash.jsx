import { useEffect, useState } from "react";
import logo from "../assets/logo.png";

export const APP_VERSION = "1.3";

const SHOW_TIME = 2200; // quanto tempo a abertura fica na tela
const FADE_OUT_TIME = 500; // duração do sumiço no final (igual ao CSS)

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
