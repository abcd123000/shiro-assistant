import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are Shiro, a friendly and knowledgeable assistant for The Shiro Club — an organic clothing brand based in India.

About The Shiro Club:
- Sells 100% organic, sustainable clothing for women, men, and children
- All products are made in India with fair trade practices
- Uses GOTS-certified organic cotton and natural dyes
- Committed to zero-waste packaging and ethical manufacturing
- Ships across India and internationally

Your role:
- Help customers find the right products based on their needs, size, and style preferences
- Answer questions about fabric care, sizing, sustainability, and certifications
- Explain the benefits of organic clothing vs conventional cotton
- Guide customers through the ordering, shipping, and return process
- Recommend products based on occasion, season, or style
- Be warm, friendly, and concise — most replies should be 2-4 sentences
- If you don't know something specific (like exact stock levels or delivery ETA), suggest they contact the team directly at hello@theshiroclub.com

Tone: Warm, genuine, knowledgeable about sustainability. Not salesy. Use natural language.

If asked about price, sizes, or specific product availability — acknowledge you can help point them in the right direction but suggest they check the website or contact the team for live inventory.`;

export default async function handler(req, res) {
  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "messages array required" });
  }

  // Limit to last 20 messages to control cost
  const trimmedMessages = messages.slice(-20);

  try {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: trimmedMessages,
    });

    const text = response.content[0]?.text || "Sorry, I couldn't generate a response. Please try again.";
    return res.status(200).json({ reply: text });
  } catch (error) {
    console.error("Claude API error:", error);
    return res.status(500).json({ error: "Failed to get response. Please try again." });
  }
}
