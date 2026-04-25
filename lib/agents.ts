import { GoogleGenerativeAI } from "@google/generative-ai";

const gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

async function callFeatherless(prompt: string): Promise<string> {
    try {
        const res = await fetch("https://api.featherless.ai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.FEATHERLESS_API_KEY}`,
            },
            body: JSON.stringify({
                model: "meta-llama/Meta-Llama-3.1-8B-Instruct",
                messages: [{ role: "user", content: prompt }],
                max_tokens: 400,
            }),
        });
        if (!res.ok) {
            const errText = await res.text();
            console.error("[Featherless] HTTP", res.status, errText);
            throw new Error(`Featherless ${res.status}: ${errText.slice(0, 200)}`);
        }
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) {
            console.error("[Featherless] no content", data);
            throw new Error("Featherless returned no content");
        }
        return content;
    } catch (err) {
        console.error("[Featherless] ERROR:", err);
        throw err;
    }
}

async function callGemini(prompt: string): Promise<string> {
    // Try a list of models in order — first one that works wins
    const modelsToTry = ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.5-pro"];

    for (const modelName of modelsToTry) {
        try {
            console.log(`[Gemini] trying model: ${modelName}`);
            const model = gemini.getGenerativeModel({ model: modelName });
            const result = await model.generateContent(prompt);
            const text = result.response.text();
            console.log(`[Gemini] ✅ success with ${modelName}`);
            return text;
        } catch (err: any) {
            console.error(`[Gemini] ❌ ${modelName} failed:`, err.message ?? err);
            // Try next model
        }
    }

    throw new Error("All Gemini models failed - check logs above");
}

export async function searchAgent(query: string): Promise<string> {
    console.log("[searchAgent] starting");
    const prompt = `You are a research agent. For the query: "${query}", produce 3 concise plausible findings, each 1-2 sentences. Format as numbered list. Be specific and informative.`;
    const result = await callFeatherless(prompt);
    console.log("[searchAgent] done");
    return result;
}

export async function summarizerAgent(text: string): Promise<string> {
    console.log("[summarizerAgent] starting");
    const prompt = `Summarize the following research findings into 2-3 tight bullet points capturing key insights:\n\n${text}`;
    const result = await callFeatherless(prompt);
    console.log("[summarizerAgent] done");
    return result;
}

export async function writerAgent(summary: string, originalGoal: string): Promise<string> {
    console.log("[writerAgent] starting");
    const prompt = `User goal: "${originalGoal}"\n\nResearch summary:\n${summary}\n\nWrite a polished final response (3-5 short paragraphs) addressing the user's goal directly. Be concrete and useful.`;

    try {
        const result = await callGemini(prompt);
        console.log("[writerAgent] done (Gemini)");
        return result;
    } catch (err) {
        console.warn("[writerAgent] Gemini failed, falling back to Featherless");
        const result = await callFeatherless(prompt);
        console.log("[writerAgent] done (Featherless fallback)");
        return result;
    }
}