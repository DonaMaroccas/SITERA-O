export type Review = {
  id: string;
  product: string;
  stars: number;
  text: string;
  approved: boolean;
};
export type Report = { reviews: Review[]; counts: Record<string, number> };
export function updateReport(
  data: Report,
  body: any,
  admin: boolean,
  id: string,
) {
  const { action, product, text, stars, events } = body;
  if (
    action === "review" &&
    typeof product === "string" &&
    /^p-[a-z0-9-]{1,62}$/.test(product) &&
    typeof text === "string" &&
    text.trim() &&
    text.length <= 350 &&
    Number.isInteger(stars) &&
    stars >= 1 &&
    stars <= 5 &&
    data.reviews.length < 1000
  )
    data.reviews.unshift({
      product,
      id,
      text: text.trim(),
      stars,
      approved: false,
    });
  else if (admin && (action === "approve" || action === "remove")) {
    data.reviews = data.reviews
      .filter((x) => x.id !== body.id || action !== "remove")
      .map((x) => (x.id === body.id ? { ...x, approved: true } : x));
  } else if (
    action === "metrics" &&
    Array.isArray(events) &&
    events.length <= 30
  ) {
    for (const e of events) {
      if (
        typeof e !== "string" ||
        !(
          /^(view|add):[pk]-[a-z0-9-]{1,62}$/.test(e) ||
          (/^(search|miss):[a-z0-9 .-]{3,48}$/.test(e) &&
            !/(?:\D*\d){6}/.test(e))
        )
      )
        continue;
      if (data.counts[e] || Object.keys(data.counts).length < 5000)
        data.counts[e] = (data.counts[e] || 0) + 1;
    }
  } else throw Error();
  return data;
}
