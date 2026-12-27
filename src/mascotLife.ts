export const additions = [
  "Carinho na cabeça",
  "No colo",
  "Paraquedas",
  "Tontura",
  "Olhar atento",
  "Dar a pata",
  "Cócegas",
  "Coçar a orelha",
  "Bocejo",
  "Bolinha",
  "Ossinho",
  "Jornal",
  "Café",
  "Fones de ouvido",
  "Procurando Woodstock",
  "Selfie",
  "Caça às ofertas",
  "Carrinho de compras",
  "Economia",
  "Calculadora",
  "Cupom",
  "Saco de ração",
  "Motinho",
  "Sacola",
  "Bom dia",
  "Boa noite",
  "Chuva",
  "Calor",
  "Aniversário",
  "Dia de festa",
  "Pouso do Woodstock",
  "Ossinho roubado",
  "Esconde-esconde",
  "Cartinha",
  "Fazendo as pazes",
];
export function occasion(date: string) {
  const md = date.slice(5);
  if (md.startsWith("12-") && md <= "12-25") return 3;
  if (md === "10-31") return 8;
  if (md.startsWith("06-")) return 9;
  // Carnival Tuesday falls 47 days before Easter.
  const y = Number(date.slice(0, 4)),
    a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100;
  const h =
    (19 * a +
      b -
      Math.floor(b / 4) -
      Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) +
      15) %
    30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const d = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const until =
    (Date.UTC(y, Math.floor(d / 31) - 1, (d % 31) + 1) - Date.parse(date)) /
    86400000;
  return until >= 47 && until <= 50 ? 10 : -1;
}
export function shopClock() {
  const now = new Date();
  const timeZone = "America/Sao_Paulo";
  const date = now.toLocaleDateString("sv-SE", { timeZone });
  const hour = Number(
    now.toLocaleTimeString("pt-BR", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }),
  );
  return { date, hour, holiday: occasion(date) };
}
export function mood(n: number, count: number) {
  if (n === 5 || n === 26 || n === 43) return "Sonolento";
  if (n === 9) return "Triste";
  if ([18, 8, 52].includes(n)) return "Apaixonado";
  if ([12, 16, 46].includes(n)) return "Radiante";
  if ([3, 7, 24, 35, 36].includes(n) || count >= 3) return "Empolgado";
  if ([1, 6, 29, 32, 34, 37].includes(n)) return "Curioso";
  return "Animado";
}
