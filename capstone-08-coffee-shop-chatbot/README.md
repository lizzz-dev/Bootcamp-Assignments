# Capstone 08 — Daily Brew Coffee Shop Assistant

Next.js customer assistant chatbot for **Daily Brew** that demonstrates the difference between the **User Prompt** (customer input) and the **System Prompt** (hidden role, store menu/hours, and guardrails).

## System Prompt Design (`src/lib/systemPrompt.ts`)

- **Role**: Friendly coffee barista at Daily Brew
- **Store Info**:
  - Caramel Cold Brew — `$5.00`
  - Iced Latte — `$4.50`
  - Blueberry Muffin — `$3.50`
  - Hours — `7 AM – 9 PM`
- **Guardrails**:
  - Refuses questions unrelated to Daily Brew
  - Always recommends the Caramel Cold Brew (`$5.00`)

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional LLM API Key

The chat API route (`src/app/api/chat/route.ts`) works out-of-the-box using the built-in **Local Barista Engine**, or you can add either key to `.env.local` to route through a live LLM with the same System Prompt:

```env
GEMINI_API_KEY=your_key_here
# or
OPENAI_API_KEY=your_key_here
```
