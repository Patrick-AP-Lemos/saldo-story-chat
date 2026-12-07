<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Bank data lives in src/lib/bank/data.ts (fixed fictitious Plaid-sandbox-style set); all calculations in src/lib/bank/tools.ts as pure functions, tested in src/test/bank-rules.test.ts. Why: the model must only read data through tools, never compute or invent it.
- Chat agent: src/lib/chat.server.ts runs a Responses-API tool loop on the Lovable AI Gateway; UI cards/tables/charts come from tool results stored in messages.blocks, not from model text. Why: displayed numbers stay exact.
- Swapping to a real integration (Plaid/MCP) means replacing the tool executors in tools.ts, keeping the same Block shapes.

- Keep the rendered conversation snapshot until saved messages are fetched and navigation completes; this prevents the first-send empty-state flash.
- Apply date defaults and private-request guards in code before/around the tool loop; prompts alone cannot guarantee reproducible periods or refusals.
- The 5 greeting suggestions are answered deterministically by src/lib/quick-answers.ts (no AI call); free text uses the AI. Why: suggestions must work even when AI is unavailable.
