import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { describeAgentError, runAgent } from "./chat.server";
import type { Json } from "@/integrations/supabase/types";

export const sendChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ conversationId: z.string().uuid().nullable(), text: z.string().trim().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let conversationId = data.conversationId;
    if (!conversationId) {
      const { data: conv, error } = await supabase
        .from("conversations")
        .insert({ user_id: userId, title: data.text.slice(0, 60) })
        .select("id")
        .single();
      if (error) throw new Error("Não foi possível criar a conversa.");
      conversationId = conv.id;
    }
    const { data: prior } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at");
    await supabase.from("messages").insert({ conversation_id: conversationId, user_id: userId, role: "user", content: data.text });
    const history = [...(prior ?? []), { role: "user", content: data.text }].map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content,
    }));
    try {
      const { text, blocks } = await runAgent(history);
      await supabase.from("messages").insert({
        conversation_id: conversationId, user_id: userId, role: "assistant", content: text, blocks: blocks as unknown as Json,
      });
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
      return { conversationId, error: null as string | null };
    } catch (e) {
      console.error(e);
      return { conversationId, error: describeAgentError(e) };
    }
  });
