import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const openAiKey = Deno.env.get("OPENAI_API_KEY");
  const authHeader = request.headers.get("Authorization");

  if (!supabaseUrl || !serviceRoleKey || !authHeader) {
    return new Response(JSON.stringify({ error: "Configuração do servidor incompleta." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const token = authHeader.replace("Bearer ", "");
  const { data: userResult, error: authError } = await admin.auth.getUser(token);
  if (authError || !userResult.user) {
    return new Response(JSON.stringify({ error: "Autenticação necessária." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const body = await request.json();
  const conversationId = body.conversation_id as string;
  const message = String(body.message || "").trim();
  if (!conversationId || !message || message.length > 4000) {
    return new Response(JSON.stringify({ error: "Dados inválidos." }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { data: conversation, error: conversationError } = await admin
    .from("helptec_conversas")
    .select("id, customer_id")
    .eq("id", conversationId)
    .single();

  if (conversationError || !conversation || conversation.customer_id !== userResult.user.id) {
    return new Response(JSON.stringify({ error: "Conversa não autorizada." }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!openAiKey) {
    await admin.from("helptec_mensagens").insert([{
      conversation_id: conversationId,
      sender_id: null,
      sender_type: "celeste",
      content: "A integração da Celeste aguarda a configuração da chave OPENAI_API_KEY no servidor.",
    }]);
    return new Response(JSON.stringify({ status: "configuration_required" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { data: history } = await admin
    .from("helptec_mensagens")
    .select("sender_type, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(30);

  const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "Você é a Celeste, assistente da loja Help-Tec. Responda com clareza sobre catálogo, pedidos e suporte. Não invente dados comerciais, pagamentos ou garantias.",
        },
        ...(history || []).map((entry) => ({
          role: entry.sender_type === "customer" ? "user" : "assistant",
          content: entry.content,
        })),
      ],
    }),
  });

  if (!aiResponse.ok) {
    await admin.from("helptec_mensagens").insert([{
      conversation_id: conversationId,
      sender_id: null,
      sender_type: "celeste",
      content: "A Celeste está temporariamente indisponível. Tente novamente mais tarde.",
    }]);
    return new Response(JSON.stringify({ status: "provider_unavailable" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const aiJson = await aiResponse.json();
  const answer = aiJson.choices?.[0]?.message?.content?.trim();
  if (!answer) {
    return new Response(JSON.stringify({ error: "Resposta inválida do provedor." }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  await admin.from("helptec_mensagens").insert([{
    conversation_id: conversationId,
    sender_id: null,
    sender_type: "celeste",
    content: answer,
  }]);

  return new Response(JSON.stringify({ status: "ok" }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
