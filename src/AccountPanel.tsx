import { useState } from "react";
import { Modal } from "./ui";
import { demo, read, write } from "./api";
import { emptyMember, emptyPet, type Member, type Pet } from "./member";
import type { Account } from "./account";
import {
  money,
  isBulk,
  linesFor,
  pricing,
  type Catalog,
  type Cart,
} from "./catalog";

export function reminders(m: Member) {
  if (!m.alerts) return [];
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  return m.pets.flatMap((p) => {
    const msgs: string[] = [];
    if (p.birthday && p.birthday.slice(5) === today.slice(5))
      msgs.push("Hoje é aniversário de " + p.name + "!");
    if (
      p.interval &&
      p.last &&
      Date.parse(p.last) + Number(p.interval) * 86400000 <= Date.parse(today)
    )
      msgs.push(
        "Hora de repor " + (p.food || "o alimento") + " de " + p.name + ".",
      );
    return msgs;
  });
}
export function AccountPanel({
  onRegistered,
  account: a,
  close,
  data,
  repeat,
}: {
  onRegistered: () => void;
  account: Account;
  close: () => void;
  data: Catalog;
  repeat: (cart: Cart) => void;
}) {
  const member = a.profile;
  const past = member
    ? [
        ...read<Member["history"]>("recent:" + member.email, []),
        ...member.history,
      ].slice(0, 12)
    : [];
  const [m, set] = useState(() => ({
    ...(member || emptyMember),
    street: member
      ? [member.street, member.number, member.area, member.more]
          .filter(Boolean)
          .join(", ")
      : "",
    number: "",
    area: "",
    more: "",
  }));
  const [tab, show] = useState("Meu perfil"),
    [mode, switchMode] = useState("phone"),
    [password, pw] = useState(""),
    [saved, note] = useState(""),
    [erase, remove] = useState(false);
  const pets = m.pets.length ? m.pets : [emptyPet];
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  function petField(i: number, key: keyof Pet, value: string) {
    set({
      ...m,
      pets: pets.map((pet, j) => (i === j ? { ...pet, [key]: value } : pet)),
    });
  }
  function go(next: string) {
    switchMode(next);
    pw("");
    a.fail("");
  }
  const credential = (
    <label>
      {mode === "legacy" ? "Senha" : "Código de acesso"}
      <input
        required
        autoComplete="current-password"
        type="password"
        value={password}
        onChange={(e) => pw(e.target.value)}
      />
    </label>
  );
  return (
    <Modal
      title={
        member
          ? "Minha conta"
          : mode === "create"
            ? "Cadastro rápido"
            : "Entrar"
      }
      close={close}
    >
      <div className="edit form club" onInput={() => note("")}>
        {demo && (
          <small>Prévia local · use dados fictícios neste navegador.</small>
        )}
        {member && a.points !== undefined && (
          <b>Clube Mercado 2 Pets · {a.points} pontos</b>
        )}
        {member && (
          <div className="clubtabs">
            {["Meu perfil", "Recomprar", "Cupons"]
              .filter(
                (t) =>
                  t === "Meu perfil" ||
                  (t === "Recomprar"
                    ? data.options?.enabled.repeat !== false
                    : data.options?.enabled.coupons !== false),
              )
              .map((t) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => {
                    show(t);
                    note("");
                    remove(false);
                    pw("");
                  }}
                >
                  {t}
                </button>
              ))}
          </div>
        )}
        {a.error && <p role="alert">{a.error}</p>}
        {saved && <p role="status">{saved}</p>}
        {member && a.secret && (
          <details className="access">
            <summary>Acesso em outro navegador</summary>
            <small>
              Neste navegador basta seu telefone. O código é opcional e privado.
              Quem tiver o código pode entrar na conta.
            </small>
            <code>{a.secret}</code>
            <button
              className="textlink"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(a.secret);
                  note("Código copiado.");
                } catch {
                  note("Selecione o código para copiar.");
                }
              }}
            >
              Copiar código
            </button>
          </details>
        )}
        {!member && mode !== "create" ? (
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (mode === "phone") await a.byPhone(m.phone);
              else if (mode === "legacy") await a.auth(m, password, false);
              else await a.quick(m, false, password);
            }}
          >
            {mode === "legacy" && (
              <label>
                E-mail
                <input
                  required
                  type="email"
                  value={m.email}
                  onChange={(e) => set({ ...m, email: e.target.value })}
                />
              </label>
            )}
            {mode === "phone" ? (
              <>
                <label>
                  Telefone com DDD
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(21) 99999-9999"
                    maxLength={20}
                    value={m.phone}
                    onChange={(e) => set({ ...m, phone: e.target.value })}
                  />
                </label>
                <small>
                  Use o navegador em que fez o cadastro. O acesso fica salvo
                  neste aparelho.
                </small>
              </>
            ) : (
              credential
            )}
            <button className="primary" disabled={a.busy}>
              Entrar
            </button>
            <button
              type="button"
              className="textlink"
              onClick={() => go("create")}
            >
              Criar cadastro
            </button>
            {mode === "phone" ? (
              <details className="access">
                <summary>Outras formas de entrar</summary>
                <button
                  type="button"
                  className="textlink"
                  onClick={() => go("code")}
                >
                  Usar código privado
                </button>
                <button
                  type="button"
                  className="textlink"
                  onClick={() => go("legacy")}
                >
                  Usar e-mail e senha anteriores
                </button>
              </details>
            ) : (
              <button
                type="button"
                className="textlink"
                onClick={() => go("phone")}
              >
                Entrar com telefone
              </button>
            )}
            <button type="button" className="textlink" onClick={close}>
              Continuar sem cadastro
            </button>
          </form>
        ) : member && tab === "Recomprar" ? (
          <>
            <small>
              Listas preparadas para o WhatsApp neste navegador, sem confirmação
              de compra. Os preços são os de hoje.
            </small>
            {!past.length && (
              <p>Você ainda não preparou pedidos com esta conta.</p>
            )}
            {past.map((h) => {
              const lines = linesFor(data.products, h.items);
              return (
                <article className="mini" key={h.at}>
                  <strong>
                    {new Date(h.at).toLocaleDateString("pt-BR")} ·{" "}
                    {money(pricing(lines).total)}
                  </strong>
                  {lines.map(({ p, qty }) => (
                    <small key={p.id}>
                      {qty}
                      {isBulk(p) ? " g" : "×"} {p.brand} {p.name}
                    </small>
                  ))}
                  {lines.length !== Object.keys(h.items).length && (
                    <small>Alguns itens saíram do catálogo.</small>
                  )}
                  <button
                    className="primary"
                    disabled={!lines.length}
                    onClick={() => repeat(h.items)}
                  >
                    Adicionar disponíveis ao carrinho
                  </button>
                </article>
              );
            })}
          </>
        ) : member && tab === "Cupons" ? (
          <>
            {data.coupons
              .filter(
                (c) => c.enabled && c.startsAt <= today && c.expiresAt >= today,
              )
              .map((c) => (
                <div className="mini" key={c.id}>
                  <strong>
                    {c.code} ·{" "}
                    {c.type === "percent" ? c.value + "%" : money(c.value)}
                  </strong>
                  <small>
                    Até {c.expiresAt.split("-").reverse().join("/")}
                  </small>
                  <button
                    className="textlink"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(c.code);
                        note("Código copiado.");
                      } catch {
                        note("Digite " + c.code + " no carrinho.");
                      }
                    }}
                  >
                    Copiar código
                  </button>
                </div>
              ))}
            {!data.coupons.some(
              (c) => c.enabled && c.startsAt <= today && c.expiresAt >= today,
            ) && <small>Nenhum cupom ativo hoje.</small>}
          </>
        ) : (
          <form
            className="form simple-profile"
            onSubmit={async (e) => {
              e.preventDefault();
              const next = {
                ...m,
                pets: pets.filter(
                  (p) =>
                    p.name.trim() ||
                    p.size ||
                    p.species ||
                    p.stage ||
                    p.birthday ||
                    p.breed.trim(),
                ),
              };
              if (!member) {
                if (await a.quick(next, true)) onRegistered();
                return;
              }
              if (
                await a.update((old) => ({
                  ...next,
                  email: old.email,
                  likes: old.likes,
                  history: old.history,
                }))
              )
                note("Perfil salvo.");
            }}
          >
            <label>
              Nome
              <input
                required
                autoComplete="name"
                maxLength={90}
                value={m.name}
                onChange={(e) => set({ ...m, name: e.target.value })}
              />
            </label>
            <label>
              Telefone
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="(21) 99999-9999"
                maxLength={20}
                value={m.phone}
                onChange={(e) => set({ ...m, phone: e.target.value })}
              />
            </label>
            <label>
              Endereço (opcional)
              <input
                autoComplete="street-address"
                placeholder="Rua, número, bairro e complemento"
                maxLength={150}
                value={m.street}
                onChange={(e) => set({ ...m, street: e.target.value })}
              />
            </label>
            {pets.map((pet, i) => (
              <fieldset key={i} className="pet-short">
                <legend>
                  {pets.length > 1 ? "Pet " + (i + 1) : "Seu pet"} · opcional
                </legend>
                <label>
                  Nome do pet
                  <input
                    maxLength={80}
                    value={pet.name}
                    onChange={(e) => petField(i, "name", e.target.value)}
                  />
                </label>
                <div className="pair">
                  <label>
                    Porte
                    <select
                      aria-label="Porte"
                      value={pet.size || ""}
                      onChange={(e) => petField(i, "size", e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {["Mini", "Pequeno", "Médio", "Grande", "Gigante"].map(
                        (x) => (
                          <option key={x}>{x}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Raça
                    <input
                      maxLength={80}
                      value={pet.breed}
                      onChange={(e) => petField(i, "breed", e.target.value)}
                    />
                  </label>
                </div>
                <details>
                  <summary>Personalizar sugestões (opcional)</summary>
                  <label>
                    Aniversário do pet
                    <input
                      type="date"
                      max={today}
                      value={pet.birthday || ""}
                      onChange={(e) => petField(i, "birthday", e.target.value)}
                    />
                  </label>
                  <div className="pair">
                    <label>
                      Espécie
                      <select
                        value={pet.species}
                        onChange={(e) => petField(i, "species", e.target.value)}
                      >
                        <option value="">Selecione</option>
                        <option>Cão</option>
                        <option>Gato</option>
                      </select>
                    </label>
                    <label>
                      Fase de vida
                      <select
                        value={pet.stage || ""}
                        onChange={(e) => petField(i, "stage", e.target.value)}
                      >
                        <option value="">Selecione</option>
                        <option>Filhote</option>
                        <option>Adulto</option>
                        <option>Sênior</option>
                      </select>
                    </label>
                  </div>
                </details>
                {pets.length > 1 && (
                  <button
                    type="button"
                    className="textlink"
                    onClick={() =>
                      set({ ...m, pets: pets.filter((_, j) => j !== i) })
                    }
                  >
                    Remover pet
                  </button>
                )}
              </fieldset>
            ))}
            {pets.length < 20 && (
              <button
                type="button"
                className="textlink"
                onClick={() => set({ ...m, pets: [...pets, emptyPet] })}
              >
                + Adicionar outro pet
              </button>
            )}
            <button className="primary" disabled={a.busy}>
              {member ? "Salvar perfil" : "Cadastrar"}
            </button>
            {!member && (
              <>
                <button
                  type="button"
                  className="textlink"
                  onClick={() => go("phone")}
                >
                  Já tenho cadastro
                </button>
                <button type="button" className="textlink" onClick={close}>
                  Continuar sem cadastro
                </button>
              </>
            )}
          </form>
        )}
        {member && tab === "Meu perfil" && (
          <>
            <button
              className="textlink"
              disabled={a.busy}
              onClick={async () => {
                if (await a.leave()) close();
              }}
            >
              Sair da conta
            </button>
            <small>
              Ao sair, seu telefone continuará dando acesso neste navegador. Em
              aparelho compartilhado, esqueça o acesso.
            </small>
            <button
              className="textlink"
              disabled={a.busy}
              onClick={async () => {
                if (
                  confirm(
                    "Esquecer o acesso neste aparelho? Para voltar, será preciso usar o código privado ou o login anterior.",
                  ) &&
                  (await a.leave(false, true))
                )
                  close();
              }}
            >
              Sair e esquecer este aparelho
            </button>
            {erase ? (
              <button
                disabled={a.busy}
                onClick={async () => {
                  if (
                    confirm(
                      "Excluir permanentemente seu perfil, pets e histórico?",
                    ) &&
                    (await a.leave(true))
                  ) {
                    write("recent:" + member.email, []);
                    close();
                  }
                }}
              >
                Confirmar exclusão
              </button>
            ) : (
              <button className="textlink" onClick={() => remove(true)}>
                Excluir conta
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
