export type Loyalty = { spend: number; goal: number; reward: number };
export const defaultClub: Loyalty = { spend: 100, goal: 300, reward: 1000 };
// Both the administration controls and the server require this flag.
// A WhatsApp handoff is never a confirmed sale.
export const clubEnabled: boolean = false;
export type Ledger = {
  points: number;
  remainder: number;
  entries: {
    ref: string;
    at: number;
    paid: number;
    points: number;
    benefit: number;
  }[];
};
export function postReward(
  rule: Loyalty,
  ledger: Ledger,
  ref: string,
  paid: number | null,
) {
  if (!/^[\w-]{1,80}$/.test(ref) || ledger.entries.some((e) => e.ref === ref))
    throw Error("Referência inválida ou já registrada.");
  if (
    paid !== null &&
    (!Number.isSafeInteger(paid) || paid < 1 || paid > 99999999)
  )
    throw Error("Valor inválido.");
  const total = ledger.remainder + (paid ?? 0);
  const points = paid === null ? -rule.goal : Math.floor(total / rule.spend);
  if (ledger.points + points < 0) throw Error("Saldo insuficiente.");
  const entry = {
    ref,
    at: Date.now(),
    paid: paid ?? 0,
    points,
    benefit: paid === null ? rule.reward : 0,
  };
  return {
    points: ledger.points + points,
    remainder: paid === null ? ledger.remainder : total % rule.spend,
    entries: [...ledger.entries, entry],
  };
}
export function loyaltyBalance(
  rule: Loyalty,
  confirmedCents: number,
  redeemed: number,
) {
  const points = Math.max(
    0,
    Math.floor(confirmedCents / rule.spend) - redeemed * rule.goal,
  );
  return { points, credit: Math.floor(points / rule.goal) * rule.reward };
}
