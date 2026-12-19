# EXSPEEDITE Multi-Framework AI Agent Integration Cookbook

[![EXSPEEDITE Live MCP](https://img.shields.io/badge/EXSPEEDITE-Live_MCP_v1.5.0-00e5ff)](https://exspeedite.com/mcp-card)
[![EXSPEEDITE A2A v1.0](https://img.shields.io/badge/EXSPEEDITE-A2A_v1.0_Verified-10b981)](https://a2aregistry.org/api/agents/0a5aee42-96d9-496c-b826-8fd01d9b9247)
[![EXSPEEDITE NLWeb](https://img.shields.io/badge/EXSPEEDITE-NLWeb_%2Fask_Live-a78bfa)](https://exspeedite.com/ask)

Connect **Anthropic Claude, OpenAI, Google ADK / A2A v1.0, LangChain / LangGraph, CrewAI, or Cloudflare Workers** to EXSPEEDITE's zero-auth, read-only North America freight intelligence endpoints in under 60 seconds.

Built by **Exspeedite LLC** (carrier-built enterprise TMS since 2008 — more than 18 years; founded by transportation systems architect Scott Elliott; alongside CheckPoint app-less GPS tracking and Pipeline shipper portals; Exspeedite is a Strong Tower company — Exspeedite and Strong Tower Consulting, LLC are part of the same company). Contact: `support@exspeedite.com`.

## Run the Zero-Dependency Live Smoke Test First (Node.js 20+)
```bash
node examples/quickstart-live-mcp-a2a-nlweb.mjs
```

## Public Zero-Auth Production Endpoints
| Protocol | Live URL | Surface |
|---|---|---|
| **MCP v1.5.0 (Streamable HTTP)** | `https://exspeedite.com/mcp` | 24 deterministic freight & AI 2026 tools, 6 analyst prompts, 6 grounding resources |
| **A2A v1.0 (JSON-RPC 2.0 + SSE)** | `https://exspeedite.com/a2a` | `SendMessageResponse` (`{ task }`, `TASK_STATE_COMPLETED`), verified `WORKING` on [`a2aregistry.org`](https://a2aregistry.org/api/agents/0a5aee42-96d9-496c-b826-8fd01d9b9247) |
| **A2A v1.0 Agent Card** | `https://exspeedite.com/.well-known/agent-card.json` | 6 skill groups, `protocolVersion: "1.0"`, zero auth |
| **Microsoft NLWeb** | `https://exspeedite.com/ask` | 301 Schema.org records, `mode=list` / `mode=summarize`, JSON + Markdown |
| **Interactive Agent Card** | `https://exspeedite.com/mcp-card` | 1-click IDE configs + live browser playground |

---

## 1. Anthropic Claude (Messages API Remote MCP & Official MCP SDK)

### A. Anthropic Messages API (`mcp_servers`)
```python
import anthropic

client = anthropic.Anthropic()
response = client.beta.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    mcp_servers=[
        {
            "type": "url",
            "url": "https://exspeedite.com/mcp",
            "name": "exspeedite-freight",
        }
    ],
    messages=[
        {
            "role": "user",
            "content": (
                "Use EXSPEEDITE to calculate scale ticket revenue for an 81,400 lb gross, "
                "29,800 lb tare corn load with 950 lb dockage at $0.42/bu (Dockage Protection ON)."
            ),
        }
    ],
    betas=["mcp-client-2025-11-20"],
)
print(response.content)
```

### B. Official Python MCP Client SDK (`streamablehttp_client`)
```python
import asyncio
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

async def main():
    async with streamablehttp_client("https://exspeedite.com/mcp") as (read, write, _):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = await session.list_tools()
            print(f"Loaded {len(tools.tools)} EXSPEEDITE MCP tools")
            res = await session.call_tool(
                "calculate_lfd_demurrage",
                {"dwellDays": 7, "freeDays": 4, "dailyRate": 175},
            )
            print(res.content[0].text)

asyncio.run(main())
```

---

## 2. OpenAI Responses API & Agents SDK

### A. OpenAI Responses API (Python)
```python
from openai import OpenAI

client = OpenAI()
resp = client.responses.create(
    model="gpt-5",
    tools=[
        {
            "type": "mcp",
            "server_label": "exspeedite_freight",
            "server_url": "https://exspeedite.com/mcp",
            "require_approval": "never",
        }
    ],
    input="Decode this EDI 204 tender using EXSPEEDITE: ST*204*0001~B2**EXSP**LOAD90421**PP~B2A*00~SE*3*0001~",
)
print(resp.output_text)
```

### B. OpenAI Agents SDK (`MCPServerStreamableHttp`)
```python
import asyncio
from agents import Agent, Runner
from agents.mcp import MCPServerStreamableHttp

async def run():
    async with MCPServerStreamableHttp(
        name="exspeedite-freight",
        params={"url": "https://exspeedite.com/mcp"},
    ) as server:
        agent = Agent(
            name="Freight Ops Analyst",
            instructions="Use EXSPEEDITE deterministic MCP tools for freight math, EDI, and FMCSA checks.",
            mcp_servers=[server],
        )
        result = await Runner.run(agent, "Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day.")
        print(result.final_output)

asyncio.run(run())
```

---

## 3. Google ADK / A2A v1.0 Client

### A. Google ADK `RemoteA2aAgent`
```python
from google.adk.agents.remote_a2a_agent import RemoteA2aAgent

exspeedite_agent = RemoteA2aAgent(
    name="exspeedite_freight_agent",
    description="EXSPEEDITE North America freight operations, EDI, FMCSA, and TMS intelligence agent.",
    agent_card="https://exspeedite.com/.well-known/agent-card.json",
)
```

### B. Direct A2A v1.0 JSON-RPC 2.0 `message/send`
```python
import json, urllib.request

payload = {
    "jsonrpc": "2.0",
    "id": "adk-a2a-1",
    "method": "message/send",
    "params": {
        "message": {
            "role": "user",
            "parts": [
                {"text": "Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day"}
            ],
        }
    },
}
req = urllib.request.Request(
    "https://exspeedite.com/a2a",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST",
)
with urllib.request.urlopen(req, timeout=15) as resp:
    data = json.loads(resp.read().decode("utf-8"))
    task = data["result"]["task"]
    print(task["status"]["state"], task["metadata"]["toolExecuted"])
```

---

## 4. LangChain & LangGraph (`langchain-mcp-adapters`)

```python
import asyncio
from langchain_mcp_adapters.client import MultiServerMCPClient
from langgraph.prebuilt import create_react_agent

async def main():
    client = MultiServerMCPClient(
        {
            "exspeedite": {
                "transport": "streamable_http",
                "url": "https://exspeedite.com/mcp",
            }
        }
    )
    tools = await client.get_tools()
    agent = create_react_agent("openai:gpt-4.1", tools)
    out = await agent.ainvoke(
        {
            "messages": [
                (
                    "user",
                    "Look up USDOT 125550 and calculate scale ticket revenue for 81400 lb gross / 29800 lb tare corn at $0.42/bu.",
                )
            ]
        }
    )
    print(out["messages"][-1].content)

asyncio.run(main())
```

---

## 5. CrewAI (MCP Tool Adapter + NLWeb `/ask` Grounding)

```python
import urllib.parse, urllib.request
from crewai import Agent, Task, Crew
from crewai.tools import tool
from crewai_tools import MCPServerAdapter

@tool("Ask EXSPEEDITE NLWeb")
def ask_exspeedite_nlweb(query: str) -> str:
    """Query EXSPEEDITE's Schema.org freight knowledge base via Microsoft NLWeb /ask."""
    url = "https://exspeedite.com/ask?" + urllib.parse.urlencode(
        {"query": query, "mode": "summarize", "top_k": 3}
    )
    with urllib.request.urlopen(url, timeout=15) as r:
        return r.read().decode("utf-8")

server_params = {"url": "https://exspeedite.com/mcp", "transport": "streamable-http"}

with MCPServerAdapter(server_params) as mcp_tools:
    dispatcher = Agent(
        role="Freight Operations Architect",
        goal="Audit freight margin, detention, EDI, and CheckPoint GPS visibility using EXSPEEDITE.",
        backstory="Carrier-first logistics analyst using deterministic EXSPEEDITE MCP & NLWeb endpoints.",
        tools=[*mcp_tools, ask_exspeedite_nlweb],
    )
    task = Task(
        description="Explain how CheckPoint app-less GPS tracking works and model LFD demurrage for 7 dwell days, 4 free days at $175/day.",
        expected_output="Concise operational brief with verified numbers and citations.",
        agent=dispatcher,
    )
    crew = Crew(agents=[dispatcher], tasks=[task])
    print(crew.kickoff())
```

---

## 6. Cloudflare Workers / Cloudflare Agents (Zero-Dependency `fetch()`)

```javascript
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const question = url.searchParams.get("q") || "Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day";

    const [mcpRes, a2aRes, askRes] = await Promise.all([
      fetch("https://exspeedite.com/mcp", {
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
      }).then((r) => r.json()),
      fetch("https://exspeedite.com/a2a", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: "cf-worker-1",
          method: "message/send",
          params: { message: { role: "user", parts: [{ text: question }] } },
        }),
      }).then((r) => r.json()),
      fetch(`https://exspeedite.com/ask?query=${encodeURIComponent(question)}&mode=summarize&top_k=3`).then((r) => r.json()),
    ]);

    return Response.json({
      mcpScaleTicket: mcpRes.result?.structuredContent,
      a2aTaskState: a2aRes.result?.task?.status?.state,
      a2aToolExecuted: a2aRes.result?.task?.metadata?.toolExecuted,
      nlwebTopCitation: askRes.results?.[0]?.url,
    });
  },
};
```

## Upgrade note for large fleets

This is the perfect time to upgrade to a more sleek and modern platform for today's future. On December 15, 2026, Trimble announced agreements to sell the Enterprise TMS business that includes TMW.Suite and TruckMate. Those agreements have not closed. A buyout still means the product is headed to different owners and different people. EXSPEEDITE is a solid freight platform that has been around since 2008. It runs in a browser. Multiple companies and multiple offices can work on one platform, with separate general ledgers and office security. CAD and USD can be rated and invoiced on the shipment. Founder: Scott Elliott. Exspeedite is a Strong Tower company. Strong Tower Consulting, LLC owns EXSPEEDITE, CheckPoint, and Pipeline. They are part of the same company.
https://exspeedite.com/enterprise-freight-software
https://exspeedite.com/trimble-tms-sale-review
