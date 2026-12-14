# Paperclip Orchestrator (Antigravity Edition)

Self-hosted [Paperclip](https://github.com/paperclipai/paperclip) AI agent orchestration workspace preconfigured for **Google Antigravity CLI (`agy.exe`)** and **Paperclip MCP Server** on **Windows**.

---

## Compatibility Check Results (`paperclipai/paperclip` + Antigravity Workspace)

**Verdict: Compatible & Verified on this Windows workstation.**

| Requirement / Surface | Status | Verified Details |
| :--- | :--- | :--- |
| **Node.js Runtime** | Compatible | Requires Node `>=24.11.0`; running **`v24.14.1`**. |
| **Database** | Compatible | Uses bundled **`@embedded-postgres/windows-x64`** (`18.1.0-beta.16`) on port **`54329`**. Zero Docker or external PostgreSQL setup needed. |
| **Antigravity CLI (`agy.exe`)** | Compatible | Installed at `C:\Users\pushp\.gemini\bin\agy.exe` (`v1.5.25`, authenticated), with native **`agy.exe acp`** stdio JSON-RPC server. Works through Paperclip's built-in **`gemini_local`** ACP adapter (`agentCommand`) or **`process`** adapter (`agy.exe -p`). |
| **Windows Skills Injection** | Compatible | When symlinks are unavailable on Windows, Paperclip automatically falls back to copying runtime skills (`paperclip`, `complain`, `suggestion-box`) into `C:\Users\pushp\.gemini\skills\`. |
| **MCP Integration** | Compatible | `@paperclipai/mcp-server` (`2026.1207.0`) and `paperclipai mcp proxy` work over local stdio MCP for Antigravity IDE / CLI. |

### Windows & Antigravity Caveats to Know
1. **No Windows Background Service (`service`):** `paperclipai doctor` reports `Service management is not supported on win32`. Always start the server in a terminal using **`npm start`** (`paperclipai run --data-dir ./.paperclip`).
2. **`APPDATA` & `LOCALAPPDATA` Required in Agent Env:** Paperclip's `acpx` runner filters child environment variables. Pass `APPDATA`, `LOCALAPPDATA`, `USERPROFILE`, and `GOOGLE_GENAI_USE_GCA: "true"` inside `adapterConfig.env` (already handled automatically by `scripts/bootstrap-antigravity.mjs` and `config/antigravity-agent.template.json`), otherwise `agy.exe` command execution fails with `%AppData% is not defined`.
3. **Model Selection via `agy acp`:** Upstream `paperclipai` (`2026.1207.0`) configures models via `GEMINI_MODEL`, which `agy acp` currently leaves on your Antigravity CLI default model (`auto`). Dedicated `agy_local` / `session/set_model` support is tracked in upstream PRs (`#21121`, `#23021`, `#23022`).

---

## Project Structure

```text
paperclip-orchestrator/
├── package.json                           # Scripts: start, onboard, bootstrap:agy, health, doctor, mcp
├── scripts/
│   ├── bootstrap-antigravity.mjs          # Creates "Antigravity Workspace" + "Antigravity Lead" (agy ACP)
│   └── check-health.mjs                   # Checks agy.exe, /api/health, companies & agents
├── config/
│   ├── antigravity-agent.template.json    # JSON template for hiring additional Antigravity agents
│   └── antigravity-mcp.example.json       # MCP config examples for Antigravity IDE / CLI
├── .gitignore                             # Excludes .paperclip/ (embedded DB, keys, logs), .env, node_modules/
└── .paperclip/                            # Gitignored local runtime directory (auto-created)
```

---

## Quick Start

### 1. Start the Paperclip Server
From `C:\Users\pushp\googlews\paperclip-orchestrator`:

```powershell
# First-time setup or daily startup (runs doctor + starts embedded Postgres + API/UI)
npm start
```

*(If starting on a fresh clone where `.paperclip/` does not exist yet, run `npm run onboard` once, which initializes `.paperclip/`, creates local encryption keys, and boots the server.)*

Once booted, open the **Paperclip Web Dashboard**:
- **Dashboard & API:** http://127.0.0.1:3100

### 2. Bootstrap the Antigravity Workspace & Lead Agent
With the server running in Terminal 1, run in Terminal 2:

```powershell
npm run bootstrap:agy
```

This idempotently ensures:
- Company: **`Antigravity Workspace`**
- Agent: **`Antigravity Lead`** (`role: ceo`, `adapterType: gemini_local`, `agentCommand: C:\Users\pushp\.gemini\bin\agy.exe acp --dangerously-skip-permissions`)
- Live adapter environment validation (`POST /api/companies/:companyId/adapters/gemini_local/test-environment`)

### 3. Verify Health & Org Status

```powershell
npm run health
```

Or run built-in diagnostics:

```powershell
npm run doctor
```

---

## How to Use Paperclip with Antigravity

### Workflow A: Manage Tasks, Org Charts & Budgets from Paperclip UI
1. Open **http://127.0.0.1:3100** and select **Antigravity Workspace**.
2. Set a **Company Goal** and optionally set monthly budgets (warning/hard-stop limits).
3. Add projects pointing at any folder in `C:\Users\pushp\googlews` (e.g. `weldstock-inventory`, `salasar-enterprises`, `vitaltrace`).
4. Create an **Issue**, assign it to **Antigravity Lead** (or another hired Antigravity agent), and set status to **Todo**.
   - Paperclip automatically wakes the agent via `agy.exe acp`.
   - The agent reads its Paperclip heartbeat context + `paperclip` runtime skill, performs work in the project directory, calls Paperclip's REST API to post progress/comments, and marks the issue `done` (or requests board approval).
5. Inspect live token usage, run logs, diffs, comments, and approvals right in the UI.

### Hiring More Antigravity Agents
Use **Agents -> New Agent** in the UI (or POST to `/api/companies/<companyId>/agents`) using [config/antigravity-agent.template.json](config/antigravity-agent.template.json):
- **Adapter Type:** `gemini_local`
- **Engine:** `acp`
- **Agent Command:** `C:\Users\pushp\.gemini\bin\agy.exe acp --dangerously-skip-permissions`
- **Working Directory (`cwd`):** Target workspace/repo folder (e.g. `C:\Users\pushp\googlews\<project>`)
- **Env:** Include `APPDATA`, `LOCALAPPDATA`, `USERPROFILE`, and `GOOGLE_GENAI_USE_GCA=true`

### Alternative Adapter: One-Shot CLI (`process`)
For non-ACP batch tasks (such as scripted reviews or custom flags), choose the built-in **`process`** adapter:
- **Command:** `C:\Users\pushp\.gemini\bin\agy.exe`
- **Args:** `["--print", "--output-format", "stream-json", "--dangerously-skip-permissions", "-p", "..."]`

---

## Connecting Antigravity Back to Paperclip via MCP (Two-Way)

You can also let your interactive Antigravity sessions inspect/create/update Paperclip tasks over MCP. Examples are in [config/antigravity-mcp.example.json](config/antigravity-mcp.example.json):

### Option 1: Consented CLI Proxy (Recommended)
1. With Paperclip running, authorize once:
   ```powershell
   npx paperclipai mcp login --url http://127.0.0.1:3100/mcp
   ```
2. Register the proxy MCP server with Antigravity:
   ```powershell
   C:\Users\pushp\.gemini\bin\agy.exe mcp add paperclip -- C:\Users\pushp\googlews\paperclip-orchestrator\node_modules\.bin\paperclipai.cmd mcp proxy --url http://127.0.0.1:3100/mcp
   ```

### Option 2: Direct MCP Server (`@paperclipai/mcp-server`)
Run directly with env vars (`PAPERCLIP_API_URL`, and `PAPERCLIP_API_KEY` if authenticated mode is enabled):

```powershell
$env:PAPERCLIP_API_URL = "http://127.0.0.1:3100"
npm run mcp
```

---

## Useful Maintenance & Project CLI Commands

Paperclip CLI context (`~/.paperclip/context.json`) points to `http://127.0.0.1:3100` (`companyId: dc667073-68c9-4301-9d66-4eb199f1abb1`).

Registered **Family Tree** project:
- **Project ID:** `04ae9247-2a22-4b16-973c-b1195d0a50dc` (`urlKey: family-tree`)
- **Workspace ID:** `fc345b4e-ac20-48e6-b3e4-640b54187999`
- **Local Path:** `C:\Users\pushp\googlews\familytree-pushp`
- **Repo URL:** `https://github.com/pushpendrarait/familytree-pushp` (`main`)

```powershell
# List projects & inspect Family Tree from Paperclip CLI
npm run cli -- project list -C dc667073-68c9-4301-9d66-4eb199f1abb1
npm run cli -- project get 04ae9247-2a22-4b16-973c-b1195d0a50dc

# Update Family Tree metadata / workspace or create a change task for Antigravity Lead
npm run cli -- project update 04ae9247-2a22-4b16-973c-b1195d0a50dc --description "Updated description"
npm run cli -- issue create -C dc667073-68c9-4301-9d66-4eb199f1abb1 --project-id 04ae9247-2a22-4b16-973c-b1195d0a50dc --assignee-agent-id eb1e1e2d-0a7a-4425-a518-fa0d49a4749f --title "<change request>" --status todo --priority medium

# Reconfigure bind/mode (e.g. loopback vs LAN/Tailscale authenticated mode)
npm run configure

# Auto-repair local config/instance checks
npm run doctor:repair

# One-off database backup of embedded Postgres
.\node_modules\.bin\paperclipai.cmd db:backup --data-dir .\.paperclip
```

---

## License & Security Notes
- Upstream Paperclip is licensed under the **MIT License** ([paperclipai/paperclip](https://github.com/paperclipai/paperclip)).
- **Never commit `.paperclip/`** — it holds your local `master.key`, JWT signing secrets (`.env`), and embedded PostgreSQL data. `.gitignore` already excludes `.paperclip/` and `.env*`.
