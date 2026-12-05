import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/chat" });
  },
  head: () => ({
    meta: [
      { title: "DIO.Bank — Assistente financeiro (demonstração)" },
      { name: "description", content: "Converse com o DIO.Bank para consultar contas, saldos e gastos fictícios." },
      { property: "og:title", content: "DIO.Bank — Assistente financeiro" },
      { property: "og:description", content: "Demonstração educacional de IA, MCP e APIs financeiras com dados fictícios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
