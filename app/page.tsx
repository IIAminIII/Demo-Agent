"use client";

import { useState } from "react";

type Source = {
  title: string;
  source: string;
  category?: string;
  score?: number;
};

type ChecklistStepStatus = "pending" | "active" | "completed";

type ChecklistStep = {
  id: string;
  title: string;
  description: string;
  status: ChecklistStepStatus;
};

type SetupChecklist = {
  workflowId: "workdrive_installation";
  title: string;
  currentStepId: string;
  steps: ChecklistStep[];
};

type UserIntent =
  | "workflow_start"
  | "workflow_continue"
  | "in_scope"
  | "out_of_scope"
  | "risky_action"
  | "unclear";

type ChecklistProgress = {
  completed: number;
  total: number;
  percentage: number;
};

type AnswerType =
  | "workflow"
  | "answered"
  | "missing_docs"
  | "out_of_scope"
  | "risky_action"
  | "unclear"
  | "error";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  provider?: string;
  model?: string;
  intent?: UserIntent;
  intentReason?: string;
  answerType?: AnswerType;
  checklist?: SetupChecklist;
  progress?: ChecklistProgress;
};

type Provider = "gemini" | "groq";

const PROVIDER_STORAGE_KEY = "workdrive-ai-provider";

function getInitialProvider(): Provider {
  if (typeof window === "undefined") {
    return "gemini";
  }

  const savedProvider = window.localStorage.getItem(PROVIDER_STORAGE_KEY);

  return savedProvider === "groq" ? "groq" : "gemini";
}

function getStatusBadgeClass(status: ChecklistStepStatus): string {
  if (status === "completed") {
    return "bg-emerald-100 text-emerald-700";
  }

  if (status === "active") {
    return "bg-blue-100 text-blue-700";
  }

  return "bg-slate-200 text-slate-600";
}

function getAnswerBadgeClass(answerType?: AnswerType): string {
  if (answerType === "risky_action") {
    return "bg-amber-100 text-amber-800";
  }

  if (answerType === "workflow") {
    return "bg-blue-100 text-blue-800";
  }

  return "bg-slate-100 text-slate-600";
}

function shouldShowChecklistSafetyNote(checklist: SetupChecklist): boolean {
  return (
    checklist.currentStepId === "approve_permissions" ||
    checklist.currentStepId === "authorize_workdrive"
  );
}

function getLatestActiveChecklist(
  messages: Message[]
): SetupChecklist | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];

    if (message.role === "assistant" && message.checklist) {
      return message.checklist;
    }
  }

  return undefined;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      content:
        "Hi! I can help you understand WorkDrive for Zoho CRM features, pricing, and basic setup. What would you like to know?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [provider, setProvider] = useState<Provider>(getInitialProvider);

  function handleProviderChange(nextProvider: Provider) {
    setProvider(nextProvider);
    window.localStorage.setItem(PROVIDER_STORAGE_KEY, nextProvider);
  }

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!input.trim()) {
      return;
    }

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: input.trim(),
    };

    const updatedMessages = [...messages, userMessage];
    const latestChecklist = getLatestActiveChecklist(updatedMessages);

    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider,
          messages: updatedMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          ...(latestChecklist ? { activeChecklist: latestChecklist } : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to get response.");
      }

      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: data.reply,
        sources: data.sources || [],
        provider: data.provider,
        model: data.model,
        intent: data.intent,
        intentReason: data.intentReason,
        answerType: data.answerType,
        checklist: data.checklist,
        progress: data.progress,
      };

      setMessages((previousMessages) => [
        ...previousMessages,
        assistantMessage,
      ]);
    } catch {
      const errorMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content:
          "Sorry, something went wrong while connecting to the AI assistant.",
      };

      setMessages((previousMessages) => [...previousMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto flex min-h-[80vh] max-w-3xl flex-col rounded-2xl bg-white p-6 shadow">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              WorkDrive AI Support Agent
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Ask about features, pricing, installation steps, attachment sync,
              folder structure, or supported CRM modules.
            </p>
          </div>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            AI provider
            <select
              value={provider}
              onChange={(event) =>
                handleProviderChange(event.target.value as Provider)
              }
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            >
              <option value="gemini">Gemini</option>
              <option value="groq">Groq - Llama 3.1 8B Instant</option>
            </select>
          </label>
        </div>

        <div className="mt-6 flex-1 space-y-3 overflow-y-auto rounded-2xl border border-slate-200 p-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                  message.role === "user"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                <div>{message.content}</div>

                {message.role === "assistant" &&
                  (message.answerType === "workflow" ||
                    message.answerType === "risky_action") && (
                    <div className="mt-3">
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${getAnswerBadgeClass(
                          message.answerType
                        )}`}
                      >
                        {message.answerType === "risky_action"
                          ? "Safety notice"
                          : "Workflow"}
                      </span>
                    </div>
                  )}

                {message.role === "assistant" &&
                  message.checklist &&
                  (message.intent === "workflow_continue" ||
                    message.intent === "workflow_start" ||
                    message.answerType === "workflow" ||
                    message.intent === "risky_action") && (
                    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-slate-800">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {message.checklist.title}
                      </h3>
                      {message.progress && (
                        <div className="mt-3">
                          <p className="text-xs text-slate-600">
                            {message.progress.completed} of{" "}
                            {message.progress.total} completed (
                            {message.progress.percentage}%)
                          </p>
                          <div
                            className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={message.progress.percentage}
                            aria-label={`Installation progress: ${message.progress.completed} of ${message.progress.total} steps completed (${message.progress.percentage}%)`}
                          >
                            <div
                              className="h-full bg-blue-500"
                              style={{
                                width: `${message.progress.percentage}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                      {shouldShowChecklistSafetyNote(message.checklist) && (
                        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                          Never share passwords, access tokens, authorization
                          codes, or sensitive account screenshots in this chat.
                        </div>
                      )}
                      <div className="mt-3 space-y-3">
                        {message.checklist!.steps.map((step, index) => {
                          const isCurrentStep =
                            step.id === message.checklist!.currentStepId;

                          return (
                            <div
                              key={step.id}
                              className={`rounded-xl border p-3 ${
                                isCurrentStep
                                  ? "border-blue-200 bg-blue-50"
                                  : "border-slate-200 bg-slate-50"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p
                                      className={`text-xs font-medium uppercase tracking-wide ${
                                        isCurrentStep
                                          ? "text-blue-700"
                                          : "text-slate-500"
                                      }`}
                                    >
                                      Step {index + 1}
                                    </p>
                                    {isCurrentStep && (
                                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                                        Current step
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    className={`mt-1 font-medium ${
                                      isCurrentStep
                                        ? "text-blue-900"
                                        : "text-slate-900"
                                    }`}
                                  >
                                    {step.title}
                                  </p>
                                </div>
                                <span
                                  className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${getStatusBadgeClass(
                                    step.status
                                  )}`}
                                >
                                  {step.status}
                                </span>
                              </div>
                              <p className="mt-2 text-xs text-slate-600">
                                {step.description}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                {message.role === "assistant" &&
                  message.sources &&
                  message.sources.length > 0 && (
                    <div className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-500">
                      <p className="mb-1 font-medium text-slate-600">
                        {message.answerType === "answered"
                          ? "Sources used:"
                          : "Sources checked:"}
                      </p>
                      <ul className="space-y-1">
                        {message.sources.map((source, index) => (
                          <li key={`${source.source}-${index}`}>
                            {source.title}{" "}
                            {source.category && (
                              <span className="text-slate-400">
                                ({source.category})
                              </span>
                            )}
                            {typeof source.score === "number" && (
                              <span className="text-slate-400">
                                {" "}
                                · Score: {source.score}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {message.role === "assistant" &&
                  (message.provider ||
                    message.model ||
                    message.intent ||
                    message.intentReason ||
                    message.answerType) && (
                    <div className="mt-2 text-[11px] text-slate-400">
                      {message.provider && (
                        <span>Provider: {message.provider}</span>
                      )}
                      {message.provider && message.model && <span> | </span>}
                      {message.model && <span>Model: {message.model}</span>}
                      {(message.provider || message.model) &&
                        message.intent && <span> | </span>}
                      {message.intent && <span>Intent: {message.intent}</span>}
                      {message.answerType && (
                        <>
                          {(message.provider ||
                            message.model ||
                            message.intent) && <span> | </span>}
                          <span>Answer: {message.answerType}</span>
                        </>
                      )}
                      {message.intentReason && (
                        <div className="mt-1 text-[10px] text-slate-400">
                          {message.intentReason}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-500">
                {provider === "groq"
                  ? "Groq is typing..."
                  : "Gemini is typing..."}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="mt-6 flex gap-3">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about WorkDrive for Zoho CRM..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm text-black outline-none focus:border-slate-900"
          />

          <button
            type="submit"
            disabled={isLoading}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </main>
  );
}
