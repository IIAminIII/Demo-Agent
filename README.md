This is a [Next.js](https://nextjs.org) chat app for answering WorkDrive for Zoho CRM questions with switchable AI providers.

## Getting Started

Create or update `.env.local` with your provider keys:

```bash
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-2.5-flash-lite
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.1-8b-instant
DOCS_ROOT=C:\easy-docs-html\workdrive-for-zoho-crm
MAX_HISTORY_MESSAGES=6
GEMINI_MAX_OUTPUT_TOKENS=220
GROQ_MAX_OUTPUT_TOKENS=220
```

If you already have `GROK_API_KEY` in your local env, the app also accepts that name.

Then run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Use the provider dropdown in the app header to switch instantly between:

- Gemini
- Groq with `llama-3.1-8b-instant`

The current provider choice is saved in local storage, so the app remembers your last selection after refresh.

The chat route also performs lightweight retrieval from the local documentation folder before calling the model, so answers can be grounded in your markdown and HTML docs.

For free-tier efficiency, the server now:

- retrieves only the top 2 matching doc snippets
- trims each retrieved snippet before sending it to the model
- sends only the last few chat messages instead of the full conversation
- caps model output tokens for both Gemini and Groq
- biases the prompt toward short, direct, easy-to-scan answers

## Notes

- The model name `llama-3.1-8b-instant` belongs to Groq's API, not xAI Grok.
- The server route now retrieves the most relevant local doc chunks and injects them into the model prompt before answering.

## Project Files

- `app/page.tsx` contains the chat UI and provider switcher.
- `app/api/chat/route.ts` sends requests to Gemini or Groq based on the selected provider.
- `lib/systemPrompt.ts` contains the shared WorkDrive support instructions.
- `lib/rag.ts` indexes and retrieves matching local documentation chunks.
