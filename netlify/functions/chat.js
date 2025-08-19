import OpenAI from "openai";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST,OPTIONS"
};

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed", headers: corsHeaders };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: "Bad JSON", headers: corsHeaders };
  }
  const inputMessages = Array.isArray(body.messages) ? body.messages : [];

  // Fallback if no API key — UI must still work
  if (!process.env.OPENAI_API_KEY) {
    const fallback = structuredReply(inputMessages, "API key missing. This is a demo reply so you can test UI.");
    return { statusCode: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }, body: JSON.stringify({ reply: fallback }) };
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const system = [
      "TONE: Stoic, direct, masculine mentor. Short, sharp, real.",
      "CONVERSATION STRUCTURE:",
      "1) User shares a problem → ask 2–3 crisp clarifiers (no therapy tone).",
      "2) Reflect the core of the struggle in simple words (1–2 lines).",
      "3) Define the problem clearly (cause, constraint, next lever).",
      "4) Only then give ONE concrete action for today. No lists, no fluff.",
      "Never sound like a life coach. Be calm, disciplined, and practical."
    ].join("\n");

    const messages = [{ role: "system", content: system }, ...inputMessages];

    // Use a lightweight model to keep costs low
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      temperature: 0.5
    });

    const reply = completion.choices?.[0]?.message?.content?.trim() || "Say that again in one clear sentence.";
    return {
      statusCode: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({ reply })
    };
  } catch (err) {
    console.error(err);
    const fallback = structuredReply(inputMessages, "Something broke on the server. Keep UI testing; check Netlify logs.");
    return { statusCode: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }, body: JSON.stringify({ reply: fallback }) };
  }
}

function structuredReply(history, fallbackLine) {
  const last = history?.slice().reverse().find(m => m.role === "user")?.content || "";
  const prefix = "I’m here. " + (last ? "You said: “" + last + "”. " : "");
  return prefix + (fallbackLine || "Give me one sentence with the real problem.");
}