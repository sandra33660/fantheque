// Fanthèque · récupère les listes de lecture PUBLIQUES d'un compte Wattpad.
// Appelée depuis l'écran « Importer » (utilisatrice connectée : JWT vérifié).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36";
const CHAMPS =
  "stories(id,title,user(name),description,completed,numParts,tags,url,mature,language(name)),nextUrl,total";

async function wp(url: string) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (!r.ok) throw new Error(`Wattpad ${r.status}`);
  return r.json();
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { user } = await req.json();
    const nom = String(user || "").trim();
    if (!/^[A-Za-z0-9_.-]{1,40}$/.test(nom)) return json({ error: "Nom de compte Wattpad invalide." }, 400);

    const base = "https://www.wattpad.com/api/v3";
    const { lists = [] } = await wp(
      `${base}/users/${encodeURIComponent(nom)}/lists?limit=100&fields=lists(id,name,numStories)`,
    );
    const resultat = [];
    for (const l of lists) {
      const stories = [];
      let url: string | null = `${base}/lists/${l.id}/stories?limit=100&offset=0&fields=${CHAMPS}`;
      for (let page = 0; url && page < 30; page++) {
        const d = await wp(url);
        stories.push(...(d.stories || []));
        url = d.nextUrl || null;
      }
      resultat.push({ id: l.id, name: l.name, stories });
    }
    return json({ user: nom, lists: resultat });
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
});
