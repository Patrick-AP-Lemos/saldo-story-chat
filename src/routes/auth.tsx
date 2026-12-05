import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DemoBadge, Monogram } from "@/components/chat/Brand";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — DIO.Bank" },
      { name: "description", content: "Entre para conversar com o assistente do DIO.Bank e guardar seu histórico." },
      { property: "og:title", content: "Entrar — DIO.Bank" },
      { property: "og:description", content: "Demonstração educacional com dados fictícios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function GoogleG() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ kind: "error", text: "E-mail ou senha incorretos, ou e-mail ainda não confirmado." });
      navigate({ to: "/chat" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      setBusy(false);
      if (error) return setMsg({ kind: "error", text: "Não foi possível criar a conta. Verifique o e-mail e use uma senha com ao menos 6 caracteres." });
      setMsg({ kind: "info", text: "Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre." });
    }
  }

  async function social(provider: "google" | "lovable") {
    setMsg(null);
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (r.error) return setMsg({ kind: "error", text: "Não foi possível entrar agora. Tente novamente." });
    if (r.redirected) return;
    navigate({ to: "/chat" });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center gap-3">
          <Monogram className="size-11 text-xs" />
          <div>
            <h1 className="text-xl font-bold text-foreground">DIO.Bank</h1>
            <p className="text-sm text-muted-foreground">Seu assistente para entender o dinheiro</p>
          </div>
        </div>
        <DemoBadge />
        <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold">{mode === "in" ? "Entrar" : "Criar conta"}</h2>
          <div className="grid gap-2">
            <Button type="button" variant="outline" className="h-10 border-[#747775] bg-white text-[#1F1F1F] hover:bg-white/90" onClick={() => social("google")}>
              <GoogleG /> Continuar com Google
            </Button>
            <Button type="button" variant="outline" className="h-10" onClick={() => social("lovable")}>
              <LovableMark /> Continuar com Lovable
            </Button>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" /></div>
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="email">E-mail</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="password">Senha</Label><Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            {msg && <p role="status" className={`text-sm ${msg.kind === "error" ? "text-destructive" : "text-primary"}`}>{msg.text}</p>}
            <Button type="submit" className="h-10 w-full" disabled={busy}>{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}</Button>
          </form>
          <button type="button" className="w-full text-center text-sm text-primary underline-offset-4 hover:underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
            {mode === "in" ? "Ainda não tem conta? Criar conta" : "Já tem conta? Entrar"}
          </button>
        </div>
        <p className="text-center text-xs text-muted-foreground">O login serve apenas para guardar seu histórico de conversas. Nenhum banco real é acessado.</p>
      </div>
    </main>
  );
}
