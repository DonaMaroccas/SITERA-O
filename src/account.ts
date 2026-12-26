import { phone, validPhone } from "./catalog";
import { useEffect, useRef, useState } from "react";
import { demo, read, write, prefix } from "./api";
import { accessId, cleanMember, passwordKey, type Member } from "./member";
type State = { points?: number; profile?: Member; revision?: string };
type Input = {
  phone?: string;
  forget?: boolean;
  email?: string;
  password?: string;
  profile?: Member;
  register?: boolean;
  erase?: boolean;
  revision?: string;
};
async function call(method: string, input: Input = {}): Promise<State> {
  const conflict =
    "Já existe uma conta ou o cadastro mudou em outra aba. Entre novamente.";
  const invalid = input.phone
    ? "Telefone não reconhecido neste navegador. Confira o DDD ou use o aparelho do cadastro."
    : "Confira os dados de acesso.";
  if (!demo) {
    const res = await fetch("/api/member", {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(input),
    });
    if (!res.ok)
      throw Error(
        res.status === 409
          ? conflict
          : res.status === 401
            ? invalid
            : res.status === 403
              ? "Entre novamente."
              : "Não foi possível acessar o cadastro. Tente novamente.",
      );
    return res.json();
  }
  const session = prefix + "signed";
  const index = (n: string) => prefix + "trusted:" + phone(n);
  const email = input.phone
    ? localStorage.getItem(index(input.phone))
    : input.email?.trim().toLowerCase() || localStorage.getItem(session);
  if (input.phone && !email) throw Error(invalid);
  if (!email) return {};
  const key = "profile:" + email;
  const row = read<(State & { salt: string; hash: string }) | null>(key, null);
  function trust(next: State) {
    if (next.profile) localStorage.setItem(index(next.profile.phone), email!);
    return next;
  }
  if (method === "GET") return trust(row || {});
  if (input.phone) {
    if (!row?.profile || phone(input.phone) !== phone(row.profile.phone))
      throw Error(invalid);
    localStorage.setItem(session, email);
    return row;
  }
  if (method === "DELETE" && row?.profile && (input.erase || input.forget)) {
    if (input.erase) localStorage.removeItem(prefix + key);
    localStorage.removeItem(index(row.profile.phone));
    localStorage.removeItem(session);
    sessionStorage.removeItem(session);
    return {};
  }
  if (method === "DELETE" && !input.erase) {
    sessionStorage.removeItem(session);
    localStorage.removeItem(session);
    return {};
  }
  if (method === "POST" || input.erase) {
    const salt = row?.salt ?? crypto.randomUUID();
    const hash = await passwordKey(input.password || "", salt);
    if (input.register) {
      if (row) throw Error(conflict);
      const next = {
        profile: input.profile,
        hash,
        salt,
        revision: crypto.randomUUID(),
      };
      if (!write(key, next)) throw Error("Sem espaço no navegador.");
      localStorage.setItem(session, email);
      return trust(next);
    }
    if (!row || row.hash !== hash) throw Error(invalid);
    if (input.erase) {
      localStorage.removeItem(prefix + key);
      sessionStorage.removeItem(session);
      localStorage.removeItem(session);
      return {};
    }
    localStorage.setItem(session, email);
    return trust(row);
  }
  if (!row || row.revision !== input.revision) throw Error(conflict);
  const next = {
    ...row,
    profile: input.profile,
    revision: crypto.randomUUID(),
  };
  if (!write(key, next)) throw Error("Sem espaço no navegador.");
  if (
    row.profile &&
    input.profile &&
    phone(row.profile.phone) !== phone(input.profile.phone)
  )
    localStorage.removeItem(index(row.profile.phone));
  return trust(next);
}
export function useAccount(enabled=true) {
  const [secret, remember] = useState("");
  const current = useRef<State>({});
  const [profile, set] = useState<Member>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(true);
  const queue = useRef(Promise.resolve());
  function run(task: () => Promise<State>) {
    wait(true);
    const done = queue.current.then(async () => {
      try {
        const next = await task();
        write("known-client",!!next.profile);current.current = next;
        set(next.profile);
        fail("");
        return true;
      } catch (e) {
        fail(e instanceof Error ? e.message : "Falha no cadastro.");
        return false;
      }
    });
    queue.current = done.then(() => {});
    queue.current.then(() => wait(false));
    return done;
  }
  useEffect(() => {
    if(enabled&&read("known-client",true))void run(() => call("GET"));else wait(false);
  }, [enabled]);
  return {
    profile,
    secret,
    byPhone: (number: string) =>
      run(() => {
        if (!validPhone(phone(number)))
          throw Error("Informe o telefone com DDD.");
        return call("POST", { phone: phone(number) });
      }),
    quick: (m: Member, register: boolean, entry = "") =>
      run(async () => {
        const code = register
          ? crypto.randomUUID().replaceAll("-", "")
          : entry.replace(/[ -]/g, "").toLowerCase();
        if (!/^[a-f0-9]{32}$/.test(code))
          throw Error("Confira o código de acesso.");
        const email = await accessId(code);
        const result = await call("POST", {
          email,
          password: code,
          register,
          profile: register ? cleanMember({ ...m, email }) : undefined,
        });
        remember(code);
        return result;
      }),
    points: current.current.points,
    error,
    busy,
    fail,
    auth: (m: Member, password: string, register: boolean) =>
      run(() =>
        call("POST", {
          email: m.email,
          password,
          register,
          profile: register ? cleanMember(m) : undefined,
        }),
      ),
    update: (change: (m: Member) => Member) =>
      run(() => {
        if (!current.current.profile) throw Error("Entre novamente.");
        return call("PUT", {
          profile: cleanMember(change(current.current.profile)),
          revision: current.current.revision,
        });
      }),
    leave: (erase = false, forget = false) =>
      run(async () => {
        const next = await call("DELETE", { erase, forget });
        remember("");
        return next;
      }),
  };
}
export type Account = ReturnType<typeof useAccount>;
