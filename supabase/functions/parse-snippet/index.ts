// Smart Parsing edge function — detects language and returns a structured breakdown.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM = `You are an expert code analyst. Given a snippet (and optional notes), identify the programming language, give it a concise descriptive title, list helpful tags, write a clear breakdown of what it does (markdown allowed), 3-5 practical use cases, and a short practical example showing how to use it. Be concrete, accurate, and helpful for a learning developer.`;

const TOOL = {
  type: "function",
  function: {
    name: "return_breakdown",
    description: "Return a structured breakdown of the code snippet.",
    parameters: {
      type: "object",
      properties: {
        language: { type: "string", description: "Lowercase language identifier, e.g. 'typescript', 'python', 'sql', 'bash'." },
        title: { type: "string", description: "Short descriptive title, max 60 chars." },
        tags: { type: "array", items: { type: "string" }, description: "3-6 short tags." },
        summary: { type: "string", description: "One sentence summary." },
        breakdown: { type: "string", description: "Markdown explanation of what the code does, key parts, and behaviour." },
        useCases: { type: "array", items: { type: "string" }, description: "3-5 concrete use cases." },
        example: { type: "string", description: "A short practical usage example, can include a code block in markdown." },
      },
      required: ["language", "title", "tags", "summary", "breakdown", "useCases", "example"],
      additionalProperties: false,
    },
  },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const code: string = (body?.code ?? "").toString();
    const notes: string = (body?.notes ?? "").toString();
    const hint: string = (body?.languageHint ?? "").toString();

    if (!code.trim()) {
      return new Response(JSON.stringify({ error: "code is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (code.length > 20000) {
      return new Response(JSON.stringify({ error: "Snippet too large (max 20k characters)" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userMsg =
      `${hint ? `Language hint: ${hint}\n\n` : ""}${notes ? `Notes from author:\n${notes}\n\n` : ""}Code:\n\`\`\`\n${code}\n\`\`\``;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userMsg },
        ],
        tools: [TOOL],
        tool_choice: { type: "function", function: { name: "return_breakdown" } },
      }),
    });

    if (aiResp.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit reached. Please try again in a moment." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (aiResp.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted. Add credits in Settings → Workspace → Usage." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!aiResp.ok) {
      const t = await aiResp.text();
      console.error("AI gateway error", aiResp.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await aiResp.json();
    const call = data?.choices?.[0]?.message?.tool_calls?.[0];
    const args = call?.function?.arguments;
    if (!args) {
      return new Response(JSON.stringify({ error: "AI returned no structured output" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const parsed = JSON.parse(args);
    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("parse-snippet error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
