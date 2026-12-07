import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import ReactMarkdown from "react-markdown";
import { LogOut, Menu, MessageSquare, Plus, SendHorizontal, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { sendChatMessage } from "@/lib/chat.functions";
import type { Block } from "@/lib/bank/tools";
import { BlockView } from "@/components/chat/Blocks";
import { DemoBadge, Monogram } from "@/components/chat/Brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export const Route = createFileRoute("/_authenticated/chat")({
  validateSearch: (s: Record<string, unknown>): { c?: string } =>
    typeof s["c"] === "string" ? { c: s["c"] } : {},
  head: () => ({
    meta: [
      { title: "Chat — DIO.Bank" },
      { name: "description", content: "Pergunte sobre contas, saldos e gastos fictícios em linguagem simples." },
      { property: "og:title", content: "Chat — DIO.Bank" },
      { property: "og:description", content: "Demonstração educacional de IA, MCP e APIs financeiras." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatPage,
});

const SUGGESTIONS = [
  "Mostrar minhas contas",
  "Consultar saldos",
  "Ver últimas transações",
  "Quanto gastei com alimentação?",
  "Resumir minhas movimentações",
];

type Msg = { id: string; role: string; content: string; blocks: Block[] | null };

function ChatPage() {
  const { c: activeId } = Route.useSearch();
  const navigate = useNavigate({ from: "/chat" });
  const qc = useQueryClient();
  const send = useServerFn(sendChatMessage);
  const [text, setText] = useState("");
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<Msg[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const convs = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("conversations").select("id, title, updated_at").order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const fetchMessages = async (conversationId: string): Promise<Msg[]> => {
    const { data, error } = await supabase.from("messages").select("id, role, content, blocks").eq("conversation_id", conversationId).order("created_at");
    if (error) throw error;
    return data.map((m) => ({ ...m, blocks: (m.blocks as unknown as Block[] | null) ?? null }));
  };

  const msgs = useQuery({
    queryKey: ["messages", activeId ?? "new"],
    enabled: !!activeId,
    queryFn: () => fetchMessages(activeId ?? ""),
  });

  const mutation = useMutation({
    mutationFn: (input: { conversationId: string | null; text: string }) => send({ data: input }),
    onSuccess: async (res) => {
      if (res.error) setError(res.error);
      // Seed the saved cache before navigating or releasing the local conversation.
      await qc.fetchQuery({ queryKey: ["messages", res.conversationId], queryFn: () => fetchMessages(res.conversationId), staleTime: 0 });
      await qc.invalidateQueries({ queryKey: ["conversations"] });
      if (res.conversationId !== activeId) await navigate({ search: { c: res.conversationId } });
      setLocalMessages(null);
      setPendingText(null);
    },
    onError: () => {
      setError("Não foi possível enviar a mensagem. Verifique sua conexão e tente novamente.");
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("conversations").delete().eq("id", id);
    },
    onSuccess: async (_d, id) => {
      await qc.invalidateQueries({ queryKey: ["conversations"] });
      if (id === activeId) navigate({ search: {} });
    },
  });

  const messages = localMessages ?? (activeId ? (msgs.data ?? []) : []);
  const loading = mutation.isPending;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, pendingText, loading]);

  function submit(value: string) {
    const v = value.trim();
    if (!v || loading) return;
    setError(null);
    setLocalMessages(messages);
    setPendingText(v);
    setText("");
    mutation.mutate({ conversationId: activeId ?? null, text: v });
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(text);
    }
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const history = (
    <div className="flex h-full flex-col gap-3 p-3 text-sidebar-foreground">
      <div className="flex items-center gap-2 px-1 py-2">
        <Monogram className="bg-sidebar-primary text-sidebar-primary-foreground" />
        <span className="text-lg font-bold">DIO.Bank</span>
      </div>
      <Button
        className="justify-start bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
        onClick={() => { navigate({ search: {} }); setError(null); setMenuOpen(false); }}
      >
        <Plus /> Nova conversa
      </Button>
      <p className="px-1 pt-2 text-xs font-semibold text-sidebar-foreground/60 uppercase">Histórico</p>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {convs.data?.length === 0 && <p className="px-1 text-sm text-sidebar-foreground/60">Nenhuma conversa ainda.</p>}
        {convs.data?.map((c) => (
          <div key={c.id} className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-lg ${c.id === activeId ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/60"}`}>
            <button className="flex min-w-0 items-center gap-2 px-2 py-2 text-left text-sm" onClick={() => { navigate({ search: { c: c.id } }); setError(null); setMenuOpen(false); }}>
              <MessageSquare className="size-4 shrink-0 opacity-70" />
              <span className="truncate">{c.title}</span>
            </button>
            <button aria-label={`Apagar conversa ${c.title}`} className="p-2 opacity-60 hover:opacity-100" onClick={() => remove.mutate(c.id)}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </nav>
      <Button variant="ghost" className="justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground" onClick={signOut}>
        <LogOut /> Sair
      </Button>
    </div>
  );

  return (
    <div className="flex h-dvh bg-background">
      <aside className="hidden w-72 shrink-0 bg-sidebar md:block">{history}</aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b bg-card px-4 py-3">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir histórico"><Menu /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-0 bg-sidebar p-0">
              <SheetTitle className="sr-only">Histórico de conversas</SheetTitle>
              {history}
            </SheetContent>
          </Sheet>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold">Assistente DIO.Bank</h1>
            <DemoBadge />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
            <Assistant>
              <p>Olá! Sou o assistente do <strong>DIO.Bank</strong>. Posso mostrar suas contas, saldos e transações e explicar seus gastos em linguagem simples.</p>
              <p className="mt-1 text-muted-foreground">Esta é uma demonstração: todos os dados são fictícios e os valores estão em dólar (US$). Não faço pagamentos nem transferências.</p>
              {messages.length === 0 && !pendingText && !loading && <Suggestions onSelect={submit} wrap />}
            </Assistant>

            {msgs.isError && <p className="text-sm text-destructive">Não foi possível carregar esta conversa.</p>}

            {messages.map((m) =>
              m.role === "user" ? (
                <UserBubble key={m.id}>{m.content}</UserBubble>
              ) : (
                <Assistant key={m.id}>
                  <div className="space-y-3">
                    {m.blocks?.map((b, i) => <BlockView key={i} block={b} />)}
                    <div className="md text-foreground"><ReactMarkdown>{m.content}</ReactMarkdown></div>
                  </div>
                  {!loading && <Suggestions onSelect={submit} />}
                </Assistant>
              ),
            )}
            {pendingText && <UserBubble>{pendingText}</UserBubble>}
            {loading && (
              <Assistant>
                <div className="flex items-center gap-2 text-muted-foreground" role="status">
                  <span className="flex gap-1">
                    <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                    <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                    <span className="size-2 animate-bounce rounded-full bg-primary" />
                  </span>
                  Consultando os dados…
                </div>
              </Assistant>
            )}
            {error && (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
                {!loading && <Suggestions onSelect={submit} wrap />}
              </div>
            )}
            <div ref={endRef} />
          </div>
        </main>

        <form
          className="border-t bg-card px-4 py-3"
          onSubmit={(e) => { e.preventDefault(); submit(text); }}
        >
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">Mensagem</label>
            <textarea
              id="chat-input"
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
              maxLength={2000}
              placeholder="Pergunte sobre suas contas"
              className="max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button type="submit" size="icon" className="size-11 rounded-xl" disabled={!text.trim() || loading} aria-label="Enviar">
              <SendHorizontal />
            </Button>
          </div>
          <p className="mx-auto mt-1.5 max-w-3xl text-[11px] text-muted-foreground">Enter envia · Shift+Enter quebra linha · Somente consulta de dados fictícios</p>
        </form>
      </div>
    </div>
  );
}

function Suggestions({ onSelect, wrap = false }: { onSelect: (text: string) => void; wrap?: boolean }) {
  return (
    <div className={`mt-3 flex min-w-0 gap-1.5 pb-1 ${wrap ? "flex-wrap" : "overflow-x-auto"}`} aria-label="Sugestões de consulta">
      {SUGGESTIONS.map((suggestion) => (
        <Button key={suggestion} type="button" variant="outline" size="sm" onClick={() => onSelect(suggestion)} className="h-7 shrink-0 rounded-full border-primary/30 bg-accent px-2.5 text-xs text-accent-foreground hover:bg-primary hover:text-primary-foreground">
          {suggestion}
        </Button>
      ))}
    </div>
  );
}

function Assistant({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Monogram className="size-8 text-[10px]" />
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-card px-4 py-3 text-sm shadow-xs">{children}</div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm whitespace-pre-wrap text-primary-foreground">{children}</div>
    </div>
  );
}
