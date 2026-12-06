"""Demo Plaid Sandbox: cria um Item de teste, consulta contas e transacoes.

Le as credenciais de variaveis de ambiente (nunca imprime segredos):
    PLAID_CLIENT_ID   (Client ID do Sandbox)
    PLAID_SECRET      (Secret de Sandbox)

Uso (PowerShell):
    $env:PLAID_CLIENT_ID = "seu_client_id"
    $env:PLAID_SECRET = "seu_secret_de_sandbox"
    python plaid_sandbox_demo.py

Usa apenas a biblioteca padrao do Python (sem pip install).
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import date, timedelta

BASE_URL = "https://sandbox.plaid.com"
INSTITUTION_ID = "ins_109508"  # First Platypus Bank
DAYS = 90
PAGE_SIZE = 500
MAX_RETRIES = 3
RETRY_WAIT_SECONDS = 20


def call(path, body):
    """POST para a API da Plaid. Em erro, mostra so codigo e mensagem."""
    client_id = os.environ.get("PLAID_CLIENT_ID")
    secret = os.environ.get("PLAID_SECRET")
    if not client_id or not secret:
        sys.exit("Defina PLAID_CLIENT_ID e PLAID_SECRET nas variaveis de ambiente.")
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
        sys.exit(f"Falha de rede ao chamar {path}: {e.reason}")


class PlaidError(Exception):
    def __init__(self, code, message):
        super().__init__(f"{code}: {message}")
        self.code = code


def create_item():
    pub = call(
        "/sandbox/public_token/create",
        {"institution_id": INSTITUTION_ID, "initial_products": ["transactions"]},
    )["public_token"]
    exch = call("/item/public_token/exchange", {"public_token": pub})
    return exch["access_token"], exch["item_id"]


def get_transactions(access_token):
    end = date.today()
    start = end - timedelta(days=DAYS)
    txs, offset, total = [], 0, None
    while total is None or offset < total:
        data = None
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                data = call(
                    "/transactions/get",
                    {
                        "access_token": access_token,
                        "start_date": start.isoformat(),
                        "end_date": end.isoformat(),
                        "options": {"count": PAGE_SIZE, "offset": offset},
                    },
                )
                break
            except PlaidError as e:
                if e.code == "PRODUCT_NOT_READY" and attempt < MAX_RETRIES:
                    print(f"  Dados ainda nao prontos (tentativa {attempt}/{MAX_RETRIES}); aguardando {RETRY_WAIT_SECONDS}s...")
                    time.sleep(RETRY_WAIT_SECONDS)
                    continue
                raise
        total = data["total_transactions"]
        txs.extend(data["transactions"])
        offset = len(txs)
        if not data["transactions"]:
            break
    return txs, total, start, end


def fmt(n):
    return f"{n:,.2f}" if n is not None else "-"


def main():
    print("1) Criando Item de Sandbox (First Platypus Bank, produto transactions, sem webhook)...")
    access_token, item_id = create_item()
    print(f"   Item criado: {item_id}")

    print("2) Consultando contas (/accounts/get)...")
    accounts = call("/accounts/get", {"access_token": access_token})["accounts"]
    print(f"\n{'Conta':<28}{'Final':<7}{'Tipo':<22}{'Saldo atual':>14}{'Disponivel':>14}  Moeda")
    for a in accounts:
        b = a["balances"]
        tipo = f"{a.get('type', '')}/{a.get('subtype', '')}"
        print(
            f"{a['name'][:27]:<28}{(a.get('mask') or '-'):<7}{tipo[:21]:<22}"
            f"{fmt(b.get('current')):>14}{fmt(b.get('available')):>14}  {b.get('iso_currency_code') or ''}"
        )
    print(f"\nTotal de contas: {len(accounts)}")

    print(f"\n3) Consultando transacoes dos ultimos {DAYS} dias (/transactions/get, paginado)...")
    txs, total, start, end = get_transactions(access_token)
    print(f"   Periodo: {start} a {end} | transacoes retornadas: {len(txs)} de {total}")

    txs.sort(key=lambda t: t["date"], reverse=True)
    print(f"\n{'Data':<12}{'Descricao':<40}{'Valor':>12}  Categoria")
    for t in txs[:5]:
        cat = (t.get("personal_finance_category") or {}).get("primary") or ", ".join(t.get("category") or []) or "-"
        print(f"{t['date']:<12}{t['name'][:39]:<40}{fmt(t['amount']):>12}  {cat}")

    # Resumo para ajudar nas observacoes (valor positivo = saida de dinheiro na Plaid)
    saidas = sum(t["amount"] for t in txs if t["amount"] > 0)
    entradas = -sum(t["amount"] for t in txs if t["amount"] < 0)
    pendentes = sum(1 for t in txs if t.get("pending"))
    print("\nResumo (na Plaid, valor positivo = saida de dinheiro; negativo = entrada):")
    print(f"  Saidas: {fmt(saidas)} | Entradas: {fmt(entradas)} | Pendentes: {pendentes}")
    print("\nPronto. Nenhum segredo ou access_token foi exibido.")


if __name__ == "__main__":
    try:
        main()
    except PlaidError as e:
        sys.exit(f"Erro da Plaid: {e}")
