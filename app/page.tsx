"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AgentEvent, AgentName, Payment } from "@/lib/types";
import { Loader2, CheckCircle2, Circle, Zap } from "lucide-react";

const PRESETS = [
  "Research the AI agent startup landscape",
  "Summarize the state of stablecoin payments in 2026",
  "Write a launch tweet for a USDC-powered agent product",
];

const AGENT_DISPLAY: Record<AgentName, { label: string; emoji: string }> = {
  orchestrator: { label: "Orchestrator", emoji: "🧠" },
  search: { label: "Search Agent", emoji: "🔍" },
  summarize: { label: "Summarizer", emoji: "✂️" },
  write: { label: "Writer", emoji: "✍️" },
};

export default function Home() {
  const [goal, setGoal] = useState("");
  const [running, setRunning] = useState(false);
  const [agentStates, setAgentStates] = useState<Record<AgentName, "idle" | "working" | "done">>({
    orchestrator: "idle", search: "idle", summarize: "idle", write: "idle",
  });
  const [payments, setPayments] = useState<Payment[]>([]);
  const [finalReport, setFinalReport] = useState<string>("");
  const [totalCost, setTotalCost] = useState(0);
  const [txCount, setTxCount] = useState(0);

  const reset = () => {
    setAgentStates({ orchestrator: "idle", search: "idle", summarize: "idle", write: "idle" });
    setPayments([]);
    setFinalReport("");
    setTotalCost(0);
    setTxCount(0);
  };

  const run = async (taskGoal: string) => {
    if (running) return;
    reset();
    setRunning(true);
    setGoal(taskGoal);

    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: taskGoal }),
      });

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const event: AgentEvent = JSON.parse(line.slice(6));
          handleEvent(event);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRunning(false);
    }
  };

  const handleEvent = (event: AgentEvent) => {
    if (event.type === "agent_start" && event.agent) {
      setAgentStates((s) => ({ ...s, [event.agent!]: "working" }));
    } else if (event.type === "agent_complete" && event.agent) {
      setAgentStates((s) => ({ ...s, [event.agent!]: "done" }));
    } else if (event.type === "payment" && event.payment) {
      setPayments((p) => [event.payment!, ...p]);
      setTotalCost((c) => c + event.payment!.amount);
      setTxCount((n) => n + 1);
    } else if (event.type === "done" && event.finalReport) {
      setFinalReport(event.finalReport);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Top bar */}
      <header className="border-b border-zinc-800 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap className="text-emerald-400" size={24} />
          <h1 className="text-xl font-bold tracking-tight">AgentMesh</h1>
          <span className="text-xs text-zinc-500 ml-2">Powered by Arc + Circle</span>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right">
            <div className="text-xs text-zinc-500 uppercase tracking-wider">Total Settled</div>
            <div className="text-2xl font-mono text-emerald-400 font-bold">
              ${totalCost.toFixed(4)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-zinc-500 uppercase tracking-wider">Transactions</div>
            <div className="text-2xl font-mono font-bold">{txCount}</div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-6 p-8 max-w-7xl mx-auto">
        {/* LEFT */}
        <div className="col-span-5 space-y-6">
          <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
            <label className="text-xs uppercase tracking-wider text-zinc-500 mb-2 block">
              Task Goal
            </label>
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="What should the agent network do?"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm resize-none focus:outline-none focus:border-emerald-500"
              rows={3}
              disabled={running}
            />
            <button
              onClick={() => run(goal)}
              disabled={running || !goal.trim()}
              className="mt-3 w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold py-3 rounded-lg transition"
            >
              {running ? "Running..." : "Run Task"}
            </button>
            <button
              onClick={reset}
              disabled={running}
              className="mt-2 w-full text-xs text-zinc-500 hover:text-zinc-300 py-1 disabled:opacity-50"
            >
              Reset
            </button>
          </div>

          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-zinc-500">Quick Presets</div>
            {PRESETS.map((p, i) => (
              <button
                key={i}
                onClick={() => run(p)}
                disabled={running}
                className="w-full text-left bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 border border-zinc-800 rounded-lg px-4 py-3 text-sm transition"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
            <div className="text-xs uppercase tracking-wider text-zinc-500 mb-3">Agent Network</div>
            <div className="space-y-2">
              {(Object.keys(AGENT_DISPLAY) as AgentName[]).map((agent) => {
                const state = agentStates[agent];
                return (
                  <div
                    key={agent}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg border ${state === "working"
                      ? "bg-emerald-950/40 border-emerald-700"
                      : state === "done"
                        ? "bg-zinc-900 border-zinc-700"
                        : "bg-zinc-900 border-zinc-800"
                      }`}
                  >
                    <span className="text-lg">{AGENT_DISPLAY[agent].emoji}</span>
                    <span className="flex-1 text-sm">{AGENT_DISPLAY[agent].label}</span>
                    {state === "working" && (
                      <Loader2 className="animate-spin text-emerald-400" size={16} />
                    )}
                    {state === "done" && (
                      <CheckCircle2 className="text-emerald-400" size={16} />
                    )}
                    {state === "idle" && <Circle className="text-zinc-700" size={16} />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="col-span-7 space-y-4">
          <div className="text-xs uppercase tracking-wider text-zinc-500 flex items-center justify-between">
            <span>Live Transaction Feed</span>
            <span className="text-emerald-400">● Arc Testnet (live)</span>
          </div>

          <div className="space-y-3 min-h-[400px]">
            <AnimatePresence>
              {payments.map((p) => (
                <motion.div
                  key={p.txHash}
                  initial={{ opacity: 0, x: 60, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 hover:border-emerald-700 transition"
                >
                  <div className="flex items-center justify-between mb-2">

                    <div className="text-xs text-emerald-400 font-mono">
                      Settled in {p.latencyMs}ms
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-zinc-400">{p.fromLabel}</span>
                      <span className="text-zinc-600">→</span>
                      <span className="text-zinc-200">{p.toLabel}</span>
                    </div>
                    <div className="font-mono text-emerald-400 font-bold">
                      {p.amount.toFixed(4)} USDC
                    </div>
                  </div>
                  <div className="text-xs text-zinc-600 mt-1">{p.memo}</div>
                </motion.div>
              ))}
            </AnimatePresence>

            {payments.length === 0 && (
              <div className="text-center text-zinc-600 py-20 border border-dashed border-zinc-800 rounded-lg">
                Waiting for first transaction...
              </div>
            )}
          </div>

          {finalReport && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-zinc-900 border border-emerald-800 rounded-xl p-5"
            >
              <div className="text-xs uppercase tracking-wider text-emerald-400 mb-3">
                Final Report
              </div>
              <div className="text-sm text-zinc-300 whitespace-pre-wrap">{finalReport}</div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}