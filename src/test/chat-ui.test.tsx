import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ComponentType } from "react";

const mocks = vi.hoisted(() => ({ send: vi.fn(), saved: vi.fn(), navigate: vi.fn(), activeId: undefined as string | undefined }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => mocks.send }));
vi.mock("@/lib/chat.functions", () => ({ sendChatMessage: vi.fn() }));
vi.mock("@tanstack/react-router", async (original) => ({ ...await original<typeof import("@tanstack/react-router")>(), useNavigate: () => mocks.navigate }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (_table: string) => ({ select: () => ({
    order: async () => ({ data: [], error: null }),
    eq: () => ({ order: () => mocks.saved() }),
  }), delete: () => ({ eq: async () => ({ error: null }) }) }),
} }));
import { Route } from "@/routes/_authenticated/chat";

beforeEach(() => {
  mocks.activeId = undefined;
  mocks.send.mockReset();
  mocks.saved.mockReset();
  mocks.navigate.mockReset();
  vi.spyOn(Route, "useSearch").mockImplementation(() => mocks.activeId ? { c: mocks.activeId } : {});
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("preserva o primeiro envio e o indicador durante a leitura do histórico salvo", async () => {
  let finishSend: ((value: { conversationId: string; error: null }) => void) | undefined;
  let finishSaved: ((value: { data: { id: string; role: string; content: string; blocks: null }[]; error: null }) => void) | undefined;
  mocks.send.mockImplementation(() => new Promise((resolve) => { finishSend = resolve; }));
  mocks.saved.mockImplementation(() => new Promise((resolve) => { finishSaved = resolve; }));
  mocks.navigate.mockImplementation(async () => { mocks.activeId = "conversation"; });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const Page = Route.options.component as ComponentType;
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText("Mensagem"), { target: { value: "Consultar saldos" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
  await waitFor(() => expect(mocks.send).toHaveBeenCalledOnce());
  expect(screen.getByText("Consultar saldos")).toBeInTheDocument();
  expect(screen.getByRole("status")).toBeInTheDocument();
  expect(screen.queryByLabelText("Sugestões de consulta")).not.toBeInTheDocument();
  await act(async () => { finishSend?.({ conversationId: "conversation", error: null }); });
  await waitFor(() => expect(mocks.saved).toHaveBeenCalledOnce());
  // The server has finished, but persisted history is still arriving: no empty-state flash.
  expect(screen.getByText("Consultar saldos")).toBeInTheDocument();
  expect(screen.getByRole("status")).toBeInTheDocument();
  expect(screen.queryByLabelText("Sugestões de consulta")).not.toBeInTheDocument();
  await act(async () => { finishSaved?.({ data: [
    { id: "user", role: "user", content: "Consultar saldos", blocks: null },
    { id: "assistant", role: "assistant", content: "Resposta salva", blocks: null },
  ], error: null }); });
  await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  expect(screen.getAllByText("Consultar saldos")).toHaveLength(2); // one message, one suggestion
  expect(screen.getByText("Resposta salva")).toBeInTheDocument();
  expect(screen.getByLabelText("Sugestões de consulta").querySelectorAll("button")).toHaveLength(5);
  client.clear();
});