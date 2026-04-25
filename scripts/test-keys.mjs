import { GoogleGenerativeAI } from "@google/generative-ai";
import { readFileSync } from "fs";

// Load .env.local manually
const env = readFileSync(".env.local", "utf-8")
    .split("\n")
    .filter(Boolean)
    .reduce((acc, line) => {
        const [k, v] = line.split("=");
        acc[k] = v;
        return acc;
    }, {});

// Test Gemini
console.log("Testing Gemini...");
const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
const result = await model.generateContent("Say hi in 5 words.");
console.log("✅ Gemini:", result.response.text());

// Test Featherless
console.log("\nTesting Featherless...");
const res = await fetch("https://api.featherless.ai/v1/chat/completions", {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${env.FEATHERLESS_API_KEY}`,
    },
    body: JSON.stringify({
        model: "meta-llama/Meta-Llama-3.1-8B-Instruct",
        messages: [{ role: "user", content: "Say hi in 5 words." }],
        max_tokens: 50,
    }),
});
const data = await res.json();
console.log("✅ Featherless:", data.choices?.[0]?.message?.content || data);