import { useMemo, useState } from "react";
import {
  ChevronLeft,
  History,
  Loader2,
  Plus,
  Send,
  Square,
  Wand2,
} from "lucide-react";
import type { AssistantMessage } from "../../assistant/types";
import {
  createDisconnectedRuntime,
  createMockRuntime,
  useAssistantConversation,
  useAutoScroll,
} from "../../assistant/mockRuntime";

interface AssistantPanelProps {
  width: number;
  onWidthChange: (width: number) => void;
  onClose: () => void;
  onGenerateWithAI: () => void;
}

/** Minimal inline Markdown: paragraphs, **bold**, `code`, - lists. */
function renderMarkdown(text: string, keyPrefix: string) {
  return text.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, j) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={j}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={j}
            className="rounded bg-slate-100 px-1 font-mono text-[12px] dark:bg-slate-800"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={j}>{part}</span>;
    });
    if (line.startsWith("- ")) {
      return (
        <li key={`${keyPrefix}-${i}`} className="ml-4 list-disc">
          {parts}
        </li>
      );
    }
    return (
      <p key={`${keyPrefix}-${i}`} className="min-h-4">
        {parts}
      </p>
    );
  });
}

function MessageRow({ message }: { message: AssistantMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={isUser ? "flex justify-end" : ""}>
      <div
        className={[
          "max-w-full rounded-lg px-3 py-2 text-[13px] leading-relaxed",
          isUser
            ? "bg-indigo-600 text-white"
            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
        ].join(" ")}
      >
        {renderMarkdown(message.text || "…", message.id)}
        {message.streaming && (
          <Loader2 className="mt-1 h-3.5 w-3.5 animate-spin opacity-60" />
        )}
      </div>
      {message.toolCalls && message.toolCalls.length > 0 && (
        <div className="mt-1.5 space-y-1">
          {message.toolCalls.map((tool) => (
            <div
              key={tool.id}
              className="flex items-center gap-2 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400"
            >
              {tool.status === "running" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <span
                  className={[
                    "h-1.5 w-1.5 rounded-full",
                    tool.status === "succeeded"
                      ? "bg-emerald-500"
                      : tool.status === "failed"
                        ? "bg-red-500"
                        : "bg-amber-500",
                  ].join(" ")}
                />
              )}
              <span className="fd-ellipsis">{tool.label}</span>
              {tool.status === "awaiting-approval" && (
                <span className="shrink-0 font-medium text-amber-600 dark:text-amber-400">
                  needs approval
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      {message.proposal && (
        <div className="mt-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 dark:border-indigo-900 dark:bg-indigo-950/40">
          <p className="text-[13px] font-medium text-slate-800 dark:text-slate-100">
            {message.proposal.title}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {message.proposal.summary}
          </p>
          <p className="mt-1 text-xs font-medium capitalize text-indigo-600 dark:text-indigo-400">
            {message.proposal.status}
          </p>
        </div>
      )}
      {message.error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{message.error}</p>
      )}
    </div>
  );
}

/**
 * Persistent assistant panel: header, transcript, anchored composer.
 * DEV builds use an isolated mock runtime to demonstrate states; production
 * uses a disconnected runtime plus the existing AI generation entry point.
 */
export function AssistantPanel({
  width,
  onWidthChange,
  onClose,
  onGenerateWithAI,
}: AssistantPanelProps) {
  const { messages, setMessages, contextRefs, clear } = useAssistantConversation();
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"plan" | "build">("plan");
  const [busy, setBusy] = useState(false);
  const scrollRef = useAutoScroll(messages.length);

  const runtime = useMemo(
    () =>
      import.meta.env.DEV
        ? createMockRuntime(setMessages)
        : createDisconnectedRuntime(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const send = () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text },
    ]);
    if (!runtime.connected) {
      void runtime.send(text, contextRefs);
      return;
    }
    setBusy(true);
    void runtime.send(text, contextRefs).finally(() => setBusy(false));
  };

  const startResize = (e: { clientX: number; preventDefault: () => void }) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    const onMove = (ev: PointerEvent) => onWidthChange(startW + ev.clientX - startX);
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const streaming = messages.some((m) => m.streaming);

  return (
    <aside
      aria-label="Assistant"
      className="relative flex shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      style={{ width }}
    >
      {/* Header */}
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-slate-200 px-3 dark:border-slate-800">
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Assistant
        </span>
        <div className="flex-1" />
        <button
          type="button"
          title="New conversation"
          onClick={clear}
          className="fd-focus flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Conversation history"
          onClick={clear}
          className="fd-focus hidden h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        >
          <History className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Collapse assistant"
          onClick={onClose}
          className="fd-focus flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Transcript */}
      <div ref={scrollRef} className="fd-scroll flex-1 space-y-3 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Design with words
            </p>
            <p className="mx-auto mt-1 max-w-56 text-xs leading-relaxed text-slate-400">
              {runtime.connected
                ? "Describe a change. Review the proposal, then apply it."
                : "The agent harness is not connected yet. Generate diagrams with AI, or wait for the runtime."}
            </p>
            <button
              type="button"
              onClick={onGenerateWithAI}
              className="fd-focus mx-auto mt-3 inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-[13px] text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Wand2 className="h-4 w-4" />
              Generate with AI
            </button>
          </div>
        ) : (
          messages.map((m) => <MessageRow key={m.id} message={m} />)
        )}
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="rounded-lg border border-slate-200 focus-within:border-indigo-500 dark:border-slate-700">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder={
              runtime.connected
                ? "Ask about this diagram…"
                : "Assistant runtime not connected…"
            }
            disabled={!runtime.connected}
            aria-label="Assistant input"
            className="fd-scroll max-h-32 w-full resize-none bg-transparent px-3 pt-2 text-[13px] text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-slate-100"
          />
          <div className="flex items-center gap-1 px-2 pb-2">
            <div
              role="group"
              aria-label="Mode"
              className="flex rounded-md bg-slate-100 p-0.5 text-xs dark:bg-slate-800"
            >
              {(["plan", "build"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={[
                    "fd-focus rounded px-2 py-1 capitalize",
                    mode === m
                      ? "bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100"
                      : "text-slate-400",
                  ].join(" ")}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex-1" />
            {streaming ? (
              <button
                type="button"
                title="Stop"
                onClick={() => runtime.stop()}
                className="fd-focus flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                title="Send"
                onClick={send}
                disabled={!input.trim() || !runtime.connected}
                className="fd-focus flex h-8 w-8 items-center justify-center rounded-md text-white disabled:opacity-40"
                style={{ background: "var(--fd-accent)" }}
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Resize handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize assistant panel"
        onPointerDown={startResize}
        className="absolute inset-y-0 -right-1 w-2 cursor-col-resize"
      />
    </aside>
  );
}
