"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  DAILY_BREW_SYSTEM_PROMPT,
  STORE_HOURS,
  STORE_MENU,
  SYSTEM_PROMPT_SECTIONS,
} from "@/lib/systemPrompt";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SAMPLE_PROMPTS = [
  "What's on the menu?",
  "What are your hours?",
  "What do you recommend?",
  "Can you write a Python sort function?",
];

const INITIAL_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome to Daily Brew! Ask me about our menu, prices, or hours—and if you're looking for a recommendation, our Caramel Cold Brew ($5.00) is always my favorite.",
};

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"local" | "gemini" | "openai">("local");
  const [showRawPrompt, setShowRawPrompt] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (data?.mode) setMode(data.mode);

      const assistantMsg: Message = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content:
          data?.reply ??
          "Sorry, I couldn't process that right now. Have you tried our Caramel Cold Brew ($5.00)?",
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            "Something went wrong reaching the barista service. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="border-b border-stone-200 pb-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
              Daily Brew Assistant
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Customer chat powered by a hidden System Prompt (barista persona,
              menu, hours, and topic guardrails).
            </p>
          </div>
          <div className="text-xs text-stone-500">
            Hours: <span className="font-medium text-stone-800">{STORE_HOURS}</span>
          </div>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Chat Column */}
        <section className="min-w-0 lg:col-span-7">
          <div className="flex h-[560px] flex-col rounded-lg border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
              <h2 className="text-sm font-medium text-stone-900">
                Customer Chat (User Prompt)
              </h2>
              <button
                type="button"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                className="text-xs font-medium text-stone-500 hover:text-stone-900"
              >
                Reset Chat
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <span className="mb-1 text-[11px] font-medium text-stone-500">
                    {msg.role === "user" ? "Customer (User Prompt)" : "Daily Brew Barista"}
                  </span>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-stone-900 text-stone-50"
                        : "border border-stone-200 bg-stone-50 text-stone-800"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex flex-col items-start">
                  <span className="mb-1 text-[11px] font-medium text-stone-500">
                    Daily Brew Barista
                  </span>
                  <div className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-500">
                    Brewing response...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="border-t border-stone-200 bg-stone-50/60 px-5 py-3">
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {SAMPLE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(prompt)}
                    className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about our drinks, prices, or hours..."
                  className="min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* System Prompt & Store Info Column */}
        <aside className="min-w-0 space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="text-sm font-medium text-stone-900">
                Daily Brew Menu
              </h2>
              <span className="text-xs text-stone-500">{STORE_HOURS}</span>
            </div>
            <ul className="mt-3 divide-y divide-stone-100 text-sm">
              {STORE_MENU.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <div className="font-medium text-stone-900">{item.name}</div>
                    <div className="text-xs text-stone-500">{item.note}</div>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-stone-900">
                    {item.price}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <h2 className="text-sm font-medium text-stone-900">
                  Hidden System Prompt
                </h2>
                <p className="text-xs text-stone-500">
                  Engine:{" "}
                  <span className="font-mono text-stone-700">
                    {mode === "gemini"
                      ? "Gemini API"
                      : mode === "openai"
                        ? "OpenAI API"
                        : "Local Barista Engine"}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRawPrompt((prev) => !prev)}
                className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                {showRawPrompt ? "Structured View" : "Raw Prompt"}
              </button>
            </div>

            {showRawPrompt ? (
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-md border border-stone-200 bg-stone-50 p-3 font-mono text-xs leading-relaxed text-stone-800">
                {DAILY_BREW_SYSTEM_PROMPT}
              </pre>
            ) : (
              <div className="mt-3 space-y-4 text-xs leading-relaxed text-stone-700">
                <div>
                  <div className="font-semibold text-stone-900">Role</div>
                  <p className="mt-1">{SYSTEM_PROMPT_SECTIONS.role}</p>
                </div>
                <div>
                  <div className="font-semibold text-stone-900">Store Info</div>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {SYSTEM_PROMPT_SECTIONS.storeInfo.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-stone-900">Guardrails</div>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {SYSTEM_PROMPT_SECTIONS.guardrails.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
