#!/usr/bin/env node
import os from "node:os";
import path from "node:path";

const API_URL = process.env.PAPERCLIP_API_URL || "http://127.0.0.1:3100/api";
const COMPANY_NAME = process.env.PAPERCLIP_COMPANY_NAME || "Antigravity Workspace";
const WORKSPACE_CWD = process.env.PAPERCLIP_WORKSPACE_CWD || "C:\\Users\\pushp\\googlews";
const AGY_BIN = process.env.AGY_BIN || path.join(os.homedir(), ".gemini", "bin", "agy.exe");

async function api(route, options = {}) {
  const res = await fetch(`${API_URL}${route}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${options.method || "GET"} ${route}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function main() {
  const health = await api("/health");
  if (health.status !== "ok") {
    throw new Error(`Paperclip server unhealthy: ${JSON.stringify(health)}`);
  }

  const companies = await api("/companies");
  let company = companies.find((c) => c.name === COMPANY_NAME);
  if (!company) {
    company = await api("/companies", {
      method: "POST",
      body: JSON.stringify({
        name: COMPANY_NAME,
        description: "Multi-agent Antigravity orchestration company running on Paperclip + Embedded PostgreSQL",
      }),
    });
    console.log(`Created company: ${company.name} (${company.id})`);
  } else {
    console.log(`Using existing company: ${company.name} (${company.id})`);
  }

  const agents = await api(`/companies/${company.id}/agents`);
  let lead = agents.find((a) => a.name === "Antigravity Lead");
  const adapterConfig = {
    engine: "acp",
    agentCommand: `${AGY_BIN} acp --dangerously-skip-permissions`,
    cwd: WORKSPACE_CWD,
    mode: "oneshot",
    nonInteractivePermissions: "fail",
    timeoutSec: 180,
    env: {
      APPDATA: process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
      LOCALAPPDATA: process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
      USERPROFILE: process.env.USERPROFILE || os.homedir(),
      GOOGLE_GENAI_USE_GCA: "true",
    },
  };

  if (!lead) {
    lead = await api(`/companies/${company.id}/agents`, {
      method: "POST",
      body: JSON.stringify({
        name: "Antigravity Lead",
        role: "ceo",
        title: "Workspace Orchestrator Lead",
        adapterType: "gemini_local",
        adapterConfig,
      }),
    });
    console.log(`Created Antigravity Lead agent: ${lead.id}`);
  } else {
    console.log(`Using existing Antigravity Lead agent: ${lead.id}`);
  }

  const envCheck = await api(`/companies/${company.id}/adapters/gemini_local/test-environment`, {
    method: "POST",
    body: JSON.stringify({ adapterConfig }),
  });
  console.log(`Adapter environment check status: ${envCheck.status}`);
  for (const check of envCheck.checks || []) {
    console.log(`  [${check.level}] ${check.code}: ${check.message}`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
