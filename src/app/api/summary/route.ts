import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const SummarySchema = z.object({
  summary: z.string(),
  themes: z.array(z.string()),
});

export async function POST() {
  const client = new Anthropic();
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: takes, error } = await supabase
    .from("takes")
    .select("body, category, vote_count")
    .order("vote_count", { ascending: false })
    .limit(40);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!takes?.length) return Response.json({ error: "No roasts yet" }, { status: 400 });

  const list = takes.map((t) => `- [${t.category}, ${t.vote_count} votes] ${t.body}`).join("\n");

  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "low", format: zodOutputFormat(SummarySchema) },
      system:
        "You are a witty Toronto local MC-ing a live event. Write a funny, affectionate roast of the city based on what the room submitted. Keep it light and PG; no punching down at people or groups.",
      messages: [
        {
          role: "user",
          content: `Here are tonight's top Toronto complaints from the room, with vote counts:\n\n${list}\n\nReturn:\n- summary: exactly 3 punchy sentences, a "State of Toronto" address. Weight it toward the most-voted takes.\n- themes: the top 3 themes, each 2-4 words.`,
        },
      ],
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return Response.json({ error: "Claude passed on this one. Try again." }, { status: 502 });
    }
    const { summary, themes } = response.parsed_output;
    return Response.json({ summary, themes: themes.slice(0, 3) });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Anthropic.APIError ? `Claude API error (${e.status})` : "Summary failed";
    return Response.json({ error: msg }, { status: 500 });
  }
}
