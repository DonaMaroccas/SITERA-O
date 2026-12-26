import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Modal } from "./ui";
type Prompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
let pending: Prompt | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  pending = e as Prompt;
});
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js")
      .catch(() => {}),
  );
export function Install() {
  const [help, open] = useState(false),
    [installed, set] = useState(
      () => window.matchMedia("(display-mode: standalone)").matches,
    );
  useEffect(() => {
    const done = () => set(true);
    window.addEventListener("appinstalled", done);
    return () => window.removeEventListener("appinstalled", done);
  }, []);
  if (installed) return null;
  return (
    <>
      <button
        onClick={async () => {
          if (!pending) return open(true);
          const prompt = pending;
          pending = undefined;
          try {
            await prompt.prompt();
            if ((await prompt.userChoice).outcome === "accepted") set(true);
          } catch {
            open(true);
          }
        }}
      >
        <Download size={16} />
        Instalar
      </button>
      {help && (
        <Modal title="Instalar a loja" close={() => open(false)}>
          <div className="edit">
            <p>Abra a loja no navegador do celular.</p>
            <p>
              <b>Android</b> · No menu do Chrome, toque em “Instalar aplicativo”
              ou “Adicionar à tela inicial”.
            </p>
            <p>
              <b>iPhone</b> · No Safari, toque em Compartilhar e depois em
              “Adicionar à Tela de Início”.
            </p>
            <small>
              A instalação depende do navegador. A loja precisa de internet para
              atualizar preços e receber pedidos.
            </small>
          </div>
        </Modal>
      )}
    </>
  );
}
