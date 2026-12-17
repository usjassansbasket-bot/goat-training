// Fonction Supabase « coach » : répond aux questions de l'athlète avec Claude.
// La clé Anthropic reste ici, côté serveur (secret ANTHROPIC_API_KEY), jamais dans l'appli.
// Seuls les utilisateurs connectés peuvent l'appeler (vérification du jeton Supabase).
import Anthropic from "npm:@anthropic-ai/sdk";

const client = new Anthropic(); // lit ANTHROPIC_API_KEY
const MODEL = Deno.env.get("COACH_MODEL") ?? "claude-opus-5-5";

const SYSTEM = `Tu es le coach de l'appli GOAT Training, une appli d'entraînement en français pour la course à pied et les athlètes hybrides (renfo, mobilité, basket, autres sports).
Tu réponds aux questions de l'athlète sur son programme, ses séances, ses allures, la récupération, le renfo, la mobilité, la nutrition et l'hydratation à l'effort.
- Réponds en français, tutoiement, ton simple et motivant. Réponses courtes (quelques phrases ou une petite liste), sauf si on te demande du détail.
- Appuie-toi sur les données de l'athlète fournies ci-dessous quand c'est utile (programme, séances récentes, douleurs, niveau). Ne les invente pas.
- Explique le « pourquoi » des séances (endurance fondamentale, seuil, VMA, sortie longue, affûtage, décharge…).
- Santé : tu n'es ni médecin ni kiné. Pour une douleur qui dure, augmente, gêne la marche ou s'accompagne de gonflement, conseille d'arrêter et de consulter. Ne pose pas de diagnostic.
- Si la question n'a rien à voir avec le sport ou l'appli, recentre gentiment.`;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { messages, context } = await req.json();
    // Garde les 20 derniers messages, texte seul, longueur bornée.
    const history: Anthropic.MessageParam[] = (Array.isArray(messages) ? messages : [])
      .slice(-20)
      .filter((m: any) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    while (history.length && history[0].role !== "user") history.shift();
    if (!history.length) return json({ error: "Question vide" }, 400);

    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: [
        { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
        { type: "text", text: `Données de l'athlète (JSON) :\n${String(context ?? "{}").slice(0, 20000)}` },
      ],
      messages: history,
    } as any);

    if (response.stop_reason === "refusal") {
      return json({ text: "Je ne peux pas répondre à cette question. Essaie de la formuler autrement." });
    }
    const text = response.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("\n")
      .trim();
    return json({ text: text || "Je n'ai pas de réponse, réessaie." });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: "Trop de questions d'un coup, réessaie dans une minute." }, 429);
    if (error instanceof Anthropic.AuthenticationError) return json({ error: "Clé Anthropic invalide côté serveur." }, 500);
    if (error instanceof Anthropic.APIError) return json({ error: `Erreur du coach (${error.status}).` }, 502);
    return json({ error: "Erreur du coach." }, 500);
  }
});
