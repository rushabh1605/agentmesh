import { paymentLayer, realPaymentLayer } from "./payments";
import { searchAgent, summarizerAgent, writerAgent } from "./agents";
import { WALLETS, AGENT_COSTS, AgentEvent } from "./types";

export async function* orchestrate(
    userGoal: string
): AsyncGenerator<AgentEvent> {
    let totalCost = 0;

    // ── Orchestrator starts, gets paid by user ────────
    yield { type: "agent_start", agent: "orchestrator", timestamp: Date.now() };
    const userPayment = await realPaymentLayer.pay({
        from: WALLETS.user,
        fromLabel: "User",
        to: WALLETS.orchestrator,
        toLabel: "Orchestrator",
        amount: 0.01,
        memo: "Task fee (real Arc testnet tx)",
    });
    yield { type: "payment", payment: userPayment, timestamp: Date.now() };
    totalCost += 0.01;

    // ── Search ────────────────────────────────────────
    yield { type: "agent_start", agent: "search", timestamp: Date.now() };
    const findings = await searchAgent(userGoal);
    const searchPayment = await paymentLayer.pay({
        from: WALLETS.orchestrator,
        fromLabel: "Orchestrator",
        to: WALLETS.search,
        toLabel: "Search Agent",
        amount: AGENT_COSTS.search,
        memo: "Search task",
    });
    yield { type: "payment", payment: searchPayment, timestamp: Date.now() };
    yield { type: "agent_complete", agent: "search", output: findings, timestamp: Date.now() };
    totalCost += AGENT_COSTS.search;

    // ── Summarize ─────────────────────────────────────
    yield { type: "agent_start", agent: "summarize", timestamp: Date.now() };
    const summary = await summarizerAgent(findings);
    const summarizePayment = await paymentLayer.pay({
        from: WALLETS.orchestrator,
        fromLabel: "Orchestrator",
        to: WALLETS.summarize,
        toLabel: "Summarizer",
        amount: AGENT_COSTS.summarize,
        memo: "Summarize task",
    });
    yield { type: "payment", payment: summarizePayment, timestamp: Date.now() };
    yield { type: "agent_complete", agent: "summarize", output: summary, timestamp: Date.now() };
    totalCost += AGENT_COSTS.summarize;

    // ── Write ─────────────────────────────────────────
    yield { type: "agent_start", agent: "write", timestamp: Date.now() };
    const finalReport = await writerAgent(summary, userGoal);
    const writePayment = await paymentLayer.pay({
        from: WALLETS.orchestrator,
        fromLabel: "Orchestrator",
        to: WALLETS.write,
        toLabel: "Writer",
        amount: AGENT_COSTS.write,
        memo: "Write task",
    });
    yield { type: "payment", payment: writePayment, timestamp: Date.now() };
    yield { type: "agent_complete", agent: "write", output: finalReport, timestamp: Date.now() };
    totalCost += AGENT_COSTS.write;

    // ── Orchestrator complete ─────────────────────────
    yield { type: "agent_complete", agent: "orchestrator", output: "All sub-agents completed", timestamp: Date.now() };

    // ── Done ──────────────────────────────────────────
    yield {
        type: "done",
        finalReport,
        totalCost,
        timestamp: Date.now(),
    };
}