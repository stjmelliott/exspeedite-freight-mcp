#!/usr/bin/env node
/**
 * EXSPEEDITE Live Zero-Dependency Quickstart Smoke Test (Node.js 20+)
 * Runs 1 live MCP v1.5.0 call, 1 live A2A v1.0 call, and 1 live NLWeb /ask call
 * against https://exspeedite.com with zero API keys and zero external packages.
 *
 * Usage:
 *   node examples/quickstart-live-mcp-a2a-nlweb.mjs
 */

const BASE = "https://exspeedite.com";

async function timedJsonFetch(label, url, options = {}) {
  const t0 = performance.now();
  const res = await fetch(url, options);
  const elapsedMs = Math.round(performance.now() - t0);
  if (!res.ok) {
    throw new Error(`${label} failed with HTTP ${res.status}`);
  }
  const data = await res.json();
  return { status: res.status, elapsedMs, data };
}

async function main() {
  console.log("EXSPEEDITE Live MCP + A2A v1.0 + NLWeb Quickstart Smoke Test");
  console.log("============================================================");

  // 1. Live MCP v1.5.0 Streamable HTTP tool call
  const mcp = await timedJsonFetch("MCP tools/call", `${BASE}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "calculate_scale_ticket_unit_rating",
        arguments: {
          gross_lbs: 81400,
          tare_lbs: 29800,
          commodity: "corn",
          billing_unit: "bushel",
          customer_rate_per_unit: 0.42,
          dockage_lbs: 950,
          ignore_dockage: true,
        },
      },
    }),
  });
  if (mcp.data?.result?.isError || !mcp.data?.result?.structuredContent) {
    throw new Error("MCP tool call returned unexpected error payload");
  }
  console.log(
    `[PASS] MCP v1.5.0  | HTTP ${mcp.status} (${mcp.elapsedMs}ms) | tool=${mcp.data.result.structuredContent.tool} | billable_net_lbs=${mcp.data.result.structuredContent.weights?.billable_net_lbs}`
  );

  // 2. Live A2A v1.0 JSON-RPC 2.0 message/send call
  const a2a = await timedJsonFetch("A2A message/send", `${BASE}/a2a`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "quickstart-a2a-1",
      method: "message/send",
      params: {
        message: {
          role: "user",
          parts: [
            { text: "Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day" },
          ],
        },
      },
    }),
  });
  const task = a2a.data?.result?.task;
  if (!task || task.status?.state !== "TASK_STATE_COMPLETED") {
    throw new Error(`A2A v1.0 unexpected task state: ${task?.status?.state}`);
  }
  console.log(
    `[PASS] A2A v1.0    | HTTP ${a2a.status} (${a2a.elapsedMs}ms) | state=${task.status.state} | tool=${task.metadata?.toolExecuted}`
  );

  // 3. Live Microsoft NLWeb /ask call
  const ask = await timedJsonFetch(
    "NLWeb /ask",
    `${BASE}/ask?query=CheckPoint+app-less+GPS+tracking&mode=summarize&top_k=3`,
    { method: "GET" }
  );
  const topUrl = ask.data?.results?.[0]?.url;
  if (!topUrl || ask.data?.["@context"] !== "https://schema.org") {
    throw new Error("NLWeb /ask returned unexpected Schema.org payload");
  }
  console.log(
    `[PASS] NLWeb /ask  | HTTP ${ask.status} (${ask.elapsedMs}ms) | corpus=${ask.data.totalCorpusIndexed} | top1=${topUrl}`
  );

  console.log("============================================================");
  console.log("ALL 3 LIVE PROTOCOL CHECKS PASSED (exit 0).");
}

main().catch((err) => {
  console.error("[FAIL]", err.message || err);
  process.exit(1);
});
