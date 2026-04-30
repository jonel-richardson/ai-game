import {
  buildSetupPrompt,
  buildChallengePrompt,
  buildTwistPrompt,
  buildRevealPrompt,
} from "../../../lib/prompts";

const MODEL = "claude-sonnet-4-20250514";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

function pickPrompt(body) {
  const { kind, mode, players, scene, roles, beat, vote } = body;
  switch (kind) {
    case "setup":
      return buildSetupPrompt(mode, players);
    case "challenge":
      return buildChallengePrompt(mode, players, scene, roles, beat);
    case "twist":
      return buildTwistPrompt(mode, players, scene, roles);
    case "reveal":
      return buildRevealPrompt(mode, players, scene, roles, vote);
    default:
      return null;
  }
}

function extractJson(text) {
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_json_body" }, { status: 400 });
  }

  const prompt = pickPrompt(body);
  if (!prompt) {
    return Response.json({ error: "unknown_kind" }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "missing_api_key" }, { status: 500 });
  }

  let upstream;
  try {
    upstream = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        system: prompt.system,
        messages: [{ role: "user", content: prompt.user }],
      }),
    });
  } catch (err) {
    return Response.json({ error: "upstream_unreachable", detail: String(err) }, { status: 502 });
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    return Response.json({ error: "upstream_error", status: upstream.status, detail }, { status: 502 });
  }

  const payload = await upstream.json().catch(() => null);
  const text = payload?.content?.[0]?.text ?? "";
  const data = extractJson(text);
  if (!data) {
    return Response.json({ error: "bad_model_json", raw: text }, { status: 502 });
  }

  return Response.json({ data });
}
