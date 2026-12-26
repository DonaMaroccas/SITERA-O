import { Sun, Moon } from "lucide-react";
import { read, write } from "./api";
import { useState } from "react";
document.documentElement.dataset.theme = read("theme", "dark");
export function Theme() {
  const [dark, toggle] = useState(
    document.documentElement.dataset.theme !== "light",
  );
  return (
    <button
      className="themebtn"
      aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"}
      title={dark ? "Tema claro" : "Tema escuro"}
      onClick={() => {
        const theme = dark ? "light" : "dark";
        document.documentElement.dataset.theme = theme;
        write("theme", theme);
        toggle(!dark);
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}{" "}
      {dark ? "Claro" : "Escuro"}
    </button>
  );
}
