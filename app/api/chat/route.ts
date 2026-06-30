import { NextResponse } from "next/server";
import { buildSystemPrompt } from "@/lib/buildSystemPrompt";
import {
  classifyUserIntent,
  findMentionedThirdPartyServices,
  type AnswerType,
  type UserIntent,
} from "@/lib/intent";
import {
  retrieveRelevantChunks,
  type RetrievedChunk,
} from "@/lib/rag";
import {
  buildSetupStartReply,
  continueSetupChecklist,
  createDefaultSetupChecklist,
  detectChecklistReplyType,
  getChecklistProgress,
  type SetupChecklist,
} from "@/lib/setupChecklist";

const DEFAULT_PROVIDER = "gemini";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROK_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";
const MAX_HISTORY_MESSAGES = Number(process.env.MAX_HISTORY_MESSAGES || "4");
const GEMINI_MAX_OUTPUT_TOKENS = Number(
  process.env.GEMINI_MAX_OUTPUT_TOKENS || "220"
);
const GROQ_MAX_OUTPUT_TOKENS = Number(
  process.env.GROQ_MAX_OUTPUT_TOKENS || "220"
);

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type GeminiContent = {
  role: "user" | "model";
  parts: { text: string }[];
};

type ChatRequestBody = {
  messages?: ChatMessage[];
  provider?: "gemini" | "groq";
  activeChecklist?: SetupChecklist;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequestBody;
    const messages = body.messages;
    const provider = body.provider || DEFAULT_PROVIDER;
    const model = provider === "groq" ? GROQ_MODEL : GEMINI_MODEL;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Messages are required." },
        { status: 400 }
      );
    }

    if (provider !== "gemini" && provider !== "groq") {
      return NextResponse.json(
        { error: "Invalid provider selected." },
        { status: 400 }
      );
    }

    let retrievedChunks: RetrievedChunk[] = [];
    const trimmedMessages = trimMessages(messages, MAX_HISTORY_MESSAGES);
    const latestUserMessage = getLatestUserMessage(messages);

    const intentResult = classifyUserIntent(latestUserMessage, trimmedMessages);

    if (body.activeChecklist !== undefined) {
      const validationError = validateActiveChecklist(body.activeChecklist);

      if (validationError) {
        return NextResponse.json(
          { error: validationError },
          { status: 400 }
        );
      }

      const workflowReplyType = detectChecklistReplyType(
        body.activeChecklist,
        latestUserMessage
      );

      const shouldContinueWorkflow =
        workflowReplyType !== "unclear" ||
        (intentResult.intent !== "in_scope" &&
          intentResult.intent !== "out_of_scope");

      if (shouldContinueWorkflow) {
      const result = continueSetupChecklist(
        body.activeChecklist,
        latestUserMessage
      );
      const progress = getChecklistProgress(result.checklist);
      const answerType =
        result.answerType === "risky_action"
          ? ("risky_action" satisfies AnswerType)
          : ("workflow" satisfies AnswerType);
      const intent =
        answerType === "risky_action"
          ? ("risky_action" satisfies UserIntent)
          : ("workflow_continue" satisfies UserIntent);

      return NextResponse.json({
        reply: result.reply,
        answerType,
        intent,
        intentReason:
          answerType === "risky_action"
          ? "The user requested a direct action that requires admin permissions or credential access."
          : "The user is responding to the active installation checklist.",
        provider,
        model,
        sources: [],
        checklist: result.checklist,
        progress,
      });
      }
    }

    if (intentResult.intent === "out_of_scope") {
      return NextResponse.json({
        reply:
          "I can only help with WorkDrive for Zoho CRM. Do you want help with features, pricing, installation, or setup?",
        answerType: "out_of_scope" satisfies AnswerType,
        intent: intentResult.intent,
        intentReason: intentResult.reason,
        provider,
        model,
        sources: [],
      });
    }

    if (intentResult.intent === "risky_action") {
      return NextResponse.json({
        reply:
          "I can't access your Zoho CRM, install the extension directly, bypass permissions, or modify files from here. Zoho Marketplace installation and WorkDrive authorization must be approved by a Zoho CRM admin. I can guide you through the safe setup steps.",
        answerType: "risky_action" satisfies AnswerType,
        intent: intentResult.intent,
        intentReason: intentResult.reason,
        provider,
        model,
        sources: [],
      });
    }

    if (intentResult.intent === "unclear") {
      return NextResponse.json({
        reply:
          "Are you asking for installation guidance, module configuration, folder structure setup, or troubleshooting?",
        answerType: "unclear" satisfies AnswerType,
        intent: intentResult.intent,
        intentReason: intentResult.reason,
        provider,
        model,
        sources: [],
      });
    }

    if (intentResult.intent === "workflow_start") {
      const checklist = createDefaultSetupChecklist();
      const progress = getChecklistProgress(checklist);

      return NextResponse.json({
        reply: buildSetupStartReply(checklist),
        answerType: "workflow" satisfies AnswerType,
        intent: intentResult.intent,
        intentReason: intentResult.reason,
        provider,
        model,
        sources: [],
        checklist,
        progress,
      });
    }

    try {
      retrievedChunks = await retrieveRelevantChunks(latestUserMessage);
    } catch (error) {
      console.error("RAG Retrieval Error:", error);
    }

    const promptWithContext = buildSystemPrompt(retrievedChunks);
    const mentionedServices = findMentionedThirdPartyServices(latestUserMessage);
    const sources = formatSources(retrievedChunks);

    if (
      intentResult.intent === "in_scope" &&
      mentionedServices.length > 0 &&
      !chunksMentionService(retrievedChunks, mentionedServices)
    ) {
      const serviceList = mentionedServices.join(", ");

      return NextResponse.json({
        reply: `I could not find ${serviceList} support in the available WorkDrive for Zoho CRM documentation.`,
        answerType: "missing_docs" satisfies AnswerType,
        intent: intentResult.intent,
        intentReason:
          "The user asked a product compatibility question, but the retrieved documentation does not mention the requested third-party service.",
        provider,
        model,
        sources,
      });
    }

    if (provider === "gemini") {
      if (!GEMINI_API_KEY) {
        return NextResponse.json(
          { error: "GEMINI_API_KEY is not configured." },
          { status: 500 }
        );
      }

      const contents: GeminiContent[] = trimmedMessages.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: promptWithContext }],
            },
            generationConfig: {
              maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
              temperature: 0.2,
            },
            contents,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Gemini API Error:", errorText);

        return NextResponse.json(
          { error: "Something went wrong while generating the response." },
          { status: 500 }
        );
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string }>;
          };
        }>;
      };

      const reply =
        data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text || "")
          .join("")
          .trim() || "Sorry, I could not generate a response.";
      const answerType = detectAnswerType(
        reply,
        retrievedChunks.length,
        intentResult.intent
      );

      return NextResponse.json({
        reply,
        answerType,
        intent: intentResult.intent,
        intentReason: intentResult.reason,
        provider: "gemini",
        model: GEMINI_MODEL,
        sources,
      });
    }

    if (!GROQ_API_KEY) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is not configured." },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            {
              role: "system",
              content: promptWithContext,
            },
            ...trimmedMessages,
          ],
          max_completion_tokens: GROQ_MAX_OUTPUT_TOKENS,
          temperature: 0.2,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Groq API Error:", errorText);

      return NextResponse.json(
        { error: "Something went wrong while generating the response." },
        { status: 500 }
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string;
        };
      }>;
    };

    const reply =
      data.choices?.[0]?.message?.content?.trim() ||
      "Sorry, I could not generate a response.";
    const answerType = detectAnswerType(
      reply,
      retrievedChunks.length,
      intentResult.intent
    );

    return NextResponse.json({
      reply,
      answerType,
      intent: intentResult.intent,
      intentReason: intentResult.reason,
      provider: "groq",
      model: GROQ_MODEL,
      sources,
    });
  } catch (error) {
    console.error("Chat API Error:", error);

    return NextResponse.json(
      {
        error: "Something went wrong while generating the response.",
        answerType: "error" satisfies AnswerType,
      },
      { status: 500 }
    );
  }
}

function detectAnswerType(
  reply: string,
  sourceCount: number,
  intent: UserIntent
): AnswerType {
  if (intent === "out_of_scope") {
    return "out_of_scope";
  }

  if (intent === "workflow_start") {
    return "workflow";
  }

  if (intent === "risky_action") {
    return "risky_action";
  }

  if (intent === "unclear") {
    return "unclear";
  }

  const normalizedReply = reply.toLowerCase();
  const missingDocsPatterns = [
    "could not find",
    "couldn't find",
    "not found in the available documentation",
    "not available in the documentation",
    "not mentioned in the documentation",
    "documentation does not mention",
  ];

  if (
    intent === "in_scope" &&
    normalizedReply.includes("i can only help with workdrive for zoho crm")
  ) {
    return "missing_docs";
  }

  if (
    missingDocsPatterns.some((pattern) => normalizedReply.includes(pattern))
  ) {
    return "missing_docs";
  }

  if (sourceCount > 0) {
    return "answered";
  }

  if (sourceCount === 0) {
    return "missing_docs";
  }

  return "answered";
}

function validateActiveChecklist(checklist: unknown): string | null {
  if (typeof checklist !== "object" || checklist === null) {
    return "Active checklist must be an object.";
  }

  const c = checklist as Record<string, unknown>;

  if (c.workflowId !== "workdrive_installation") {
    return "Active checklist workflowId must be 'workdrive_installation'.";
  }

  if (!Array.isArray(c.steps)) {
    return "Active checklist steps must be an array.";
  }

  if (typeof c.currentStepId !== "string") {
    return "Active checklist currentStepId must be a string.";
  }

  const stepIds = c.steps.map((step) => {
    if (typeof step === "object" && step !== null && "id" in step) {
      return (step as Record<string, unknown>).id;
    }

    return undefined;
  });

  if (!stepIds.includes(c.currentStepId)) {
    return "Active checklist currentStepId must match an existing step.";
  }

  return null;
}

function getLatestUserMessage(messages: ChatMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      return messages[index].content;
    }
  }

  return "";
}

function trimMessages(
  messages: ChatMessage[],
  maxHistoryMessages: number
): ChatMessage[] {
  if (messages.length <= maxHistoryMessages) {
    return messages;
  }

  return messages.slice(-maxHistoryMessages);
}

function formatSources(chunks: RetrievedChunk[]) {
  return chunks.map((chunk) => ({
    title: chunk.title,
    source: chunk.source,
    category: chunk.category,
    score: chunk.score,
  }));
}

function chunksMentionService(
  chunks: RetrievedChunk[],
  services: string[]
): boolean {
  const combinedText = chunks
    .map((chunk) => `${chunk.title}\n${chunk.source}\n${chunk.text}`.toLowerCase())
    .join("\n");

  return services.some((service) => combinedText.includes(service.toLowerCase()));
}
