import { Payment } from "./types";

import { ethers } from "ethers";

const USDC_ADDRESS = "0x3600000000000000000000000000000000000000";
const USDC_ABI = [
    "function transfer(address to, uint256 amount) returns (bool)",
    "function balanceOf(address) view returns (uint256)",
];

export class RealArcPaymentLayer implements PaymentLayer {
    private provider: ethers.JsonRpcProvider;
    private wallet: ethers.Wallet;
    private usdc: ethers.Contract;

    constructor() {
        if (!process.env.ARC_RPC_URL || !process.env.ARC_SENDER_PRIVATE_KEY) {
            throw new Error("Missing Arc env vars");
        }
        this.provider = new ethers.JsonRpcProvider(process.env.ARC_RPC_URL);
        this.wallet = new ethers.Wallet(process.env.ARC_SENDER_PRIVATE_KEY, this.provider);
        this.usdc = new ethers.Contract(USDC_ADDRESS, USDC_ABI, this.wallet);
    }

    getBalance(_address: string): number {
        return 0;
    }

    async pay(args: {
        from: string;
        fromLabel: string;
        to: string;
        toLabel: string;
        amount: number;
        memo: string;
    }): Promise<Payment> {
        const start = Date.now();
        const amountBaseUnits = ethers.parseUnits(args.amount.toFixed(6), 6);

        const tx = await this.usdc.transfer(
            process.env.ARC_RECIPIENT_ADDRESS!,
            amountBaseUnits
        );
        await tx.wait();
        const latencyMs = Date.now() - start;

        return {
            txHash: tx.hash,
            from: this.wallet.address,
            fromLabel: args.fromLabel,
            to: process.env.ARC_RECIPIENT_ADDRESS!,
            toLabel: args.toLabel,
            amount: args.amount,
            memo: args.memo,
            settledAt: Date.now(),
            latencyMs,
        };
    }
}

export const realPaymentLayer = new RealArcPaymentLayer();

function randomHex(len: number): string {
    const chars = "0123456789abcdef";
    let s = "";
    for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * 16)];
    return s;
}

function generateTxHash(): string {
    return "0x" + randomHex(64);
}

export interface PaymentLayer {
    pay(args: {
        from: string;
        fromLabel: string;
        to: string;
        toLabel: string;
        amount: number;
        memo: string;
    }): Promise<Payment>;
    getBalance(address: string): number;
}

export class SimulatedPaymentLayer implements PaymentLayer {
    private balances: Map<string, number> = new Map();

    constructor(initialBalances: Record<string, number> = {}) {
        for (const [addr, bal] of Object.entries(initialBalances)) {
            this.balances.set(addr, bal);
        }
    }

    getBalance(address: string): number {
        return this.balances.get(address) ?? 0;
    }

    async pay(args: {
        from: string;
        fromLabel: string;
        to: string;
        toLabel: string;
        amount: number;
        memo: string;
    }): Promise<Payment> {
        // Simulate Arc settlement latency: 300–800ms feels real
        const latencyMs = 300 + Math.floor(Math.random() * 500);
        await new Promise((r) => setTimeout(r, latencyMs));

        const fromBal = this.getBalance(args.from);
        this.balances.set(args.from, fromBal - args.amount);
        this.balances.set(args.to, this.getBalance(args.to) + args.amount);

        return {
            txHash: generateTxHash(),
            from: args.from,
            fromLabel: args.fromLabel,
            to: args.to,
            toLabel: args.toLabel,
            amount: args.amount,
            memo: args.memo,
            settledAt: Date.now(),
            latencyMs,
        };
    }
}

// Singleton — pre-funded user wallet
import { WALLETS } from "./types";
export const paymentLayer = new SimulatedPaymentLayer({
    [WALLETS.user]: 1.0, // $1 USDC
    [WALLETS.orchestrator]: 0.5, // $0.50 USDC for orchestrator to pay sub-agents
});