import { phone, validPhone, type Cart } from "./catalog";
export const petFields = {
  name: "Nome do pet",
  size: "Porte",
  stage: "Fase de vida",
  species: "Espécie",
  breed: "Raça",
  birthday: "Nascimento",
  weight: "Peso (kg)",
  food: "Alimento habitual",
  interval: "Recompra a cada (dias)",
  last: "Última compra",
};
export type Pet = Record<keyof typeof petFields, string>;
export const emptyPet: Pet = {
  name: "",
  size: "",
  stage: "",
  species: "",
  breed: "",
  birthday: "",
  weight: "",
  food: "",
  interval: "",
  last: "",
};
export const fields = {
  name: "Nome completo",
  phone: "Telefone com DDD",
  street: "Rua ou avenida",
  number: "Número",
  area: "Bairro",
  more: "Complemento ou referência",
};
export type Member = Record<keyof typeof fields, string> & {
  email: string;
  pets: Pet[];
  likes: string[];
  history: { at: number; items: Cart }[];
  alerts: boolean;
};
export const emptyMember: Member = {
  email: "",
  name: "",
  phone: "",
  street: "",
  number: "",
  area: "",
  more: "",
  pets: [],
  likes: [],
  history: [],
  alerts: false,
};
export function cleanMember(m: Member): Member {
  const invalid = () => {
    throw Error("Confira o nome e o telefone com DDD.");
  };
  function str(v: string) {
    if (typeof v !== "string" || v.length > 150) invalid();
    return v.trim();
  }
  const email = str(m.email).toLowerCase();
  if (
    (!/^id:[a-f0-9]{64}$/.test(email) &&
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(email)) ||
    !str(m.name) ||
    !validPhone(phone(str(m.phone)))
  )
    invalid();
  if (
    !Array.isArray(m.pets) ||
    m.pets.length > 20 ||
    !Array.isArray(m.likes) ||
    m.likes.length > 650 ||
    !Array.isArray(m.history) ||
    m.history.length > 12
  )
    invalid();
  const id = (s: string) => {
    if (!/^[pkb]-[a-z0-9-]{1,64}$/.test(str(s))) invalid();
    return s;
  };
  const pets = m.pets.map((p) => {
    if (
      !str(p.birthday || "") &&
      !str(p.species || "") &&
      !str(p.stage || "") &&
      !str(p.name) &&
      !str(p.breed) &&
      !str(p.size || "")
    )
      invalid();
    return Object.fromEntries(
      Object.keys(emptyPet).map((k) => [k, str(p[k as keyof Pet] ?? "")]),
    ) as Pet;
  });
  const history = m.history.map((h) => {
    const pairs = Object.entries(h.items);
    if (!Number.isSafeInteger(h.at) || pairs.length > 650) invalid();
    return {
      at: h.at,
      items: Object.fromEntries(
        pairs.map(([key, n]) => {
          if (!Number.isInteger(n) || n < 1 || n > 99999) invalid();
          return [id(key), n];
        }),
      ),
    };
  });
  return {
    ...emptyMember,
    ...Object.fromEntries(
      Object.keys(fields).map((k) => [k, str(m[k as keyof typeof fields])]),
    ),
    email,
    pets,
    history,
    likes: m.likes.map(id),
    alerts: m.alerts === true,
  };
}
export async function passwordKey(password: string, salt: string) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: bytes.encode(salt),
      iterations: 600000,
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

export async function accessId(code: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(code),
  );
  return (
    "id:" +
    Array.from(new Uint8Array(bytes), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("")
  );
}
