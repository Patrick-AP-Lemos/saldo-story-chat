"""Servidor MCP local (extensao da aula): consultas Plaid Sandbox dentro do chat.

Complementa o `mcp-server-plaid` oficial, que cria Items mas nao tem ferramentas
para ler contas e transacoes. Aqui o access_token fica apenas na memoria do
servidor: o modelo nunca o recebe, e nenhum segredo e retornado.

Credenciais via variaveis de ambiente (definidas na configuracao do MCP):
    PLAID_CLIENT_ID, PLAID_SECRET  (Sandbox)
"""
import json
import os
import time
import urllib.error
import urllib.request
from datetime import date, timedelta

from mcp.server.fastmcp import FastMCP

BASE_URL = "https://sandbox.plaid.com"
DEFAULT_INSTITUTION = "ins_109508"  # First Platypus Bank
PAGE_SIZE = 500
MAX_RETRIES = 3
RETRY_WAIT_SECONDS = 20
MAX_TX_RETURNED = 200

mcp = FastMCP("plaid-sandbox-extra")

# Estado em memoria (perdido ao reiniciar o servidor)
_state = {"access_token": None, "item_id": None, "institution": None}


class PlaidError(Exception):
    def __init__(self, code, message):
        super().__init__(f"{code}: {message}")
        self.code = code


def plaid_call(path, body):
    client_id = os.environ.get("PLAID_CLIENT_ID")
    secret = os.environ.get("PLAID_SECRET")
    if not client_id or not secret:
        raise PlaidError("MISSING_CREDENTIALS", "PLAID_CLIENT_ID e PLAID_SECRET nao definidos na configuracao do MCP.")
    req = urllib.request.Request(
        BASE_URL + path,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "PLAID-CLIENT-ID": client_id,
            "PLAID-SECRET": secret,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read().decode("utf-8"))
        except Exception:
            err = {}
        raise PlaidError(err.get("error_code", f"HTTP_{e.code}"), err.get("error_message", ""))
    except urllib.error.URLError as e:
        raise PlaidError("NETWORK_ERROR", str(e.reason))


def _require_item():
    if not _state["access_token"]:
        raise PlaidError("NO_ITEM", "Nenhum Item criado nesta sessao. Chame create_sandbox_item primeiro.")
    return _state["access_token"]


@mcp.tool()
def create_sandbox_item(institution_id: str = DEFAULT_INSTITUTION) -> dict:
    """Cria um Item de Sandbox com o produto transactions (sem webhook) e o guarda
    na memoria do servidor. Padrao: First Platypus Bank (ins_109508). Retorna
    item_id e o nome da instituicao confirmada. Nao retorna o access_token."""
    pub = plaid_call(
        "/sandbox/public_token/create",
        {"institution_id": institution_id, "initial_products": ["transactions"]},
    )["public_token"]
    exch = plaid_call("/item/public_token/exchange", {"public_token": pub})
    _state["access_token"] = exch["access_token"]
    _state["item_id"] = exch["item_id"]

    inst_name = None
    try:
        item = plaid_call("/item/get", {"access_token": _state["access_token"]})["item"]
        inst_id = item.get("institution_id") or institution_id
        inst = plaid_call(
            "/institutions/get_by_id",
            {"institution_id": inst_id, "country_codes": ["US"]},
        )["institution"]
        inst_name = inst.get("name")
        _state["institution"] = {"id": inst_id, "name": inst_name}
    except PlaidError:
        _state["institution"] = {"id": institution_id, "name": None}
    return {
        "item_id": _state["item_id"],
        "institution_id": _state["institution"]["id"],
        "institution_name": inst_name,
        "observacao": "access_token mantido apenas na memoria do servidor; dados ficticios de Sandbox.",
    }


@mcp.tool()
def get_accounts() -> dict:
    """Lista as contas do Item de Sandbox criado (/accounts/get). Para contas de
    credito e emprestimo, current e o valor DEVIDO (divida); available e o limite
    ainda disponivel. Cada conta traz 'natureza' para facilitar a leitura."""
    token = _require_item()
    accounts = plaid_call("/accounts/get", {"access_token": token})["accounts"]
    out = []
    for a in accounts:
        b = a.get("balances", {})
        tipo = a.get("type")
        natureza = "divida" if tipo in ("credit", "loan") else ("investimento" if tipo == "investment" else "deposito")
        out.append(
            {
                "nome": a.get("name"),
                "final": a.get("mask"),
                "tipo": tipo,
                "subtipo": a.get("subtype"),
                "natureza": natureza,
                "saldo_atual": b.get("current"),
                "disponivel": b.get("available"),
                "moeda": b.get("iso_currency_code"),
            }
        )
    return {
        "instituicao": (_state["institution"] or {}).get("name"),
        "total_contas": len(out),
        "contas": out,
    }


@mcp.tool()
def get_transactions(days: int = 90) -> dict:
    """Consulta as transacoes dos ultimos `days` dias (/transactions/get),
    percorrendo todas as paginas. Tenta de novo ate 3 vezes se PRODUCT_NOT_READY.
    Na Plaid, valor positivo = saida de dinheiro; negativo = entrada.
    Retorna periodo, total e as transacoes (maximo 200, mais recentes primeiro)."""
    token = _require_item()
    days = max(1, min(int(days), 730))
    end = date.today()
    start = end - timedelta(days=days)
    txs, offset, total = [], 0, None
    while total is None or offset < total:
        data = None
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                data = plaid_call(
                    "/transactions/get",
                    {
                        "access_token": token,
                        "start_date": start.isoformat(),
                        "end_date": end.isoformat(),
                        "options": {"count": PAGE_SIZE, "offset": offset},
                    },
                )
                break
            except PlaidError as e:
                if e.code == "PRODUCT_NOT_READY" and attempt < MAX_RETRIES:
                    time.sleep(RETRY_WAIT_SECONDS)
                    continue
                raise
        total = data["total_transactions"]
        txs.extend(data["transactions"])
        offset = len(txs)
        if not data["transactions"]:
            break

    txs.sort(key=lambda t: t["date"], reverse=True)
    saidas = sum(t["amount"] for t in txs if t["amount"] > 0)
    entradas = -sum(t["amount"] for t in txs if t["amount"] < 0)
    moedas = sorted({t.get("iso_currency_code") for t in txs if t.get("iso_currency_code")})
    lista = []
    for t in txs[:MAX_TX_RETURNED]:
        pfc = t.get("personal_finance_category") or {}
        lista.append(
            {
                "data": t["date"],
                "descricao": t.get("name"),
                "valor": t["amount"],
                "moeda": t.get("iso_currency_code"),
                "categoria": pfc.get("primary") or ", ".join(t.get("category") or []) or None,
                "pendente": bool(t.get("pending")),
            }
        )
    return {
        "periodo": {"inicio": start.isoformat(), "fim": end.isoformat()},
        "moedas": moedas,
        "total_transacoes": total,
        "retornadas": len(lista),
        "resumo": {"saidas": round(saidas, 2), "entradas": round(entradas, 2)},
        "transacoes": lista,
    }


if __name__ == "__main__":
    mcp.run()
