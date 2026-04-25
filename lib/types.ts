export type AgentName = "orchestrator" | "search" | "summarize" | "write";

export interface Payment {
    txHash: string;
    from: string;
    fromLabel: string;
    to: string;
    toLabel: string;
    amount: number;
    memo: string;
    settledAt: number;
    latencyMs: number;
}

export interface AgentEvent {
    type: "agent_start" | "agent_complete" | "payment" | "done" | "error";
    timestamp: number;
    agent?: AgentName;
    payment?: Payment;
    output?: string;
    finalReport?: string;
    totalCost?: number;
    error?: string;
}

export const WALLETS: Record<string, string> = {
    user: "0xU5e7" + "0".repeat(36) + "A1B2",
    orchestrator: "0x0rc4" + "0".repeat(36) + "C3D4",
    search: "0x5e4c" + "0".repeat(36) + "E5F6",
    summarize: "0x5u3a" + "0".repeat(36) + "0708",
    write: "0xb22c" + "0".repeat(36) + "0a0b",
};

export const AGENT_COSTS: Record<string, number> = {
    search: 0.001,
    summarize: 0.002,
    write: 0.005,
};