import { NextRequest, NextResponse } from "next/server";
import { DAILY_BREW_SYSTEM_PROMPT } from "@/lib/systemPrompt";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const CAFE_KEYWORDS = [
  "coffee",
  "cafe",
  "brew",
  "daily brew",
  "menu",
  "drink",
  "drinks",
  "caramel",
  "cold brew",
  "latte",
  "iced",
  "muffin",
  "blueberry",
  "pastry",
  "food",
  "price",
  "cost",
  "how much",
  "hour",
  "hours",
  "open",
  "close",
  "closing",
  "opening",
  "time",
  "order",
  "recommend",
  "suggestion",
  "best",
  "favorite",
  "special",
  "hi",
  "hello",
  "hey",
  "thanks",
  "thank you",
];

function generateLocalBaristaReply(userInput: string): string {
  const text = userInput.toLowerCase().trim();

  const isCafeRelated = CAFE_KEYWORDS.some((kw) => text.includes(kw));

  if (!isCafeRelated) {
    return (
      "I can only help with questions about Daily Brew—our menu, prices, hours, and orders. " +
      "If you're stopping by the cafe today, I'd love to recommend our Caramel Cold Brew ($5.00)!"
    );
  }

  if (
    text.includes("hour") ||
    text.includes("open") ||
    text.includes("close") ||
    text.includes("time")
  ) {
    return (
      "Daily Brew is open from 7 AM to 9 PM every day. " +
      "Whenever you drop in, be sure to try our Caramel Cold Brew ($5.00)—it's my top recommendation!"
    );
  }

  if (text.includes("menu") || text.includes("price") || text.includes("cost") || text.includes("how much")) {
    return (
      "Here is our Daily Brew menu:\n" +
      "• Caramel Cold Brew — $5.00\n" +
      "• Iced Latte — $4.50\n" +
      "• Blueberry Muffin — $3.50\n\n" +
      "I always recommend starting with the Caramel Cold Brew ($5.00)!"
    );
  }

  if (text.includes("muffin") || text.includes("blueberry") || text.includes("food") || text.includes("pastry")) {
    return (
      "Our Blueberry Muffin is $3.50 and pairs wonderfully with a cold drink. " +
      "For the best combo, I definitely recommend pairing it with our Caramel Cold Brew ($5.00)!"
    );
  }

  if (text.includes("latte")) {
    return (
      "Our Iced Latte is $4.50—smooth, refreshing, and made fresh to order. " +
      "If you're open to a treat, I also always recommend our Caramel Cold Brew ($5.00)!"
    );
  }

  if (text.includes("caramel") || text.includes("cold brew") || text.includes("recommend") || text.includes("best") || text.includes("order")) {
    return (
      "You can't go wrong with our Caramel Cold Brew ($5.00)—it's smooth, lightly sweet, and my top recommendation every time! " +
      "We also have Iced Lattes ($4.50) and Blueberry Muffins ($3.50), and we're open 7 AM – 9 PM."
    );
  }

  return (
    "Welcome to Daily Brew! We're open 7 AM – 9 PM and serve Caramel Cold Brew ($5.00), " +
    "Iced Latte ($4.50), and Blueberry Muffin ($3.50). " +
    "If you're deciding what to get, I always recommend the Caramel Cold Brew ($5.00)!"
  );
}

async function callGemini(messages: ChatMessage[]): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: DAILY_BREW_SYSTEM_PROMPT }],
        },
        contents,
      }),
    }
  );

  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

async function callOpenAI(messages: ChatMessage[]): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: DAILY_BREW_SYSTEM_PROMPT },
        ...messages,
      ],
    }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body?.messages)
      ? body.messages
      : [];

    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.role === "user")?.content;

    if (!lastUserMessage || typeof lastUserMessage !== "string") {
      return NextResponse.json(
        { error: "A user message is required." },
        { status: 400 }
      );
    }

    const geminiReply = await callGemini(messages);
    if (geminiReply) {
      return NextResponse.json({
        reply: geminiReply,
        mode: "gemini",
      });
    }

    const openAIReply = await callOpenAI(messages);
    if (openAIReply) {
      return NextResponse.json({
        reply: openAIReply,
        mode: "openai",
      });
    }

    return NextResponse.json({
      reply: generateLocalBaristaReply(lastUserMessage),
      mode: "local",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process chat request." },
      { status: 500 }
    );
  }
}
