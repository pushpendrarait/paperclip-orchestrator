#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const API_URL = process.env.PAPERCLIP_API_URL || "http://127.0.0.1:3100/api";
const AGY_BIN = process.env.AGY_BIN || path.join(os.homedir(), ".gemini", "bin", "agy.exe");

async function main() {
  console.log("Node version:", process.version);
  console.log("Antigravity CLI:", AGY_BIN, fs.existsSync(AGY_BIN) ? "FOUND" : "MISSING");

  const healthRes = await fetch(`${API_URL}/health`);
  const health = await healthRes.json();
  console.log(`Paperclip /api/health (${healthRes.status}):`, health.status, "version:", health.version, "mode:", health.deploymentMode);

  const companies = await (await fetch(`${API_URL}/companies`)).json();
  console.log(`Companies (${companies.length}):`);
  for (const c of companies) {
    const agents = await (await fetch(`${API_URL}/companies/${c.id}/agents`)).json();
    console.log(`  - ${c.name} [${c.id}] (${agents.length} agents)`);
    for (const a of agents) {
      console.log(`      * ${a.name} (${a.role}, adapter=${a.adapterType}, status=${a.status})`);
    }
  }
}

main().catch((err) => {
  console.error("Health check failed (is Paperclip running via 'npm start'?):", err.message);
  process.exit(1);
});
