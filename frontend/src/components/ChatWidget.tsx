"use client";

import { ArrowUp, FileText, MessageSquareText, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { CallMeBack } from "@/components/CallMeBack";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { type ChatBuild, type ChatTurn, sendChat } from "@/lib/api";
import { buildLeadDetails, buildMessage, buildQuery, CATEGORY_META, formatINR, priceSummary, quotePath } from "@/lib/parts";
import { whatsappWith } from "@/lib/site";
import { chatFallbackText } from "@/lib/whatsapp-text";

type Message = ChatTurn & { builds?: ChatBuild[]; choices?: string[]; failed?: boolean };

const STORAGE_KEY = "dgb-chat";
const STARTERS = [
  "Help me find my best PC",
  "Best gaming PC under ₹1.5 lakh",
  "PC for video editing, budget ₹2 lakh",
  "Which RTX 5060 cards do you have?",
];

function readSaved(): Message[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function BuildCards({ builds }: { builds: ChatBuild[] }) {
  if (builds.length === 1) return <div className="mt-2"><BuildCard build={builds[0]!} /></div>;
  return (
    <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
      {builds.map((b) => (
        <div key={b.label + b.partsTotalRupees} className="w-[86%] shrink-0 snap-start">
          <BuildCard build={b} />
        </div>
      ))}
    </div>
  );
}

function toPriced(build: ChatBuild) {
  return Object.fromEntries(build.parts.map((p) => [p.category, p]));
}

function BuildCard({ build }: { build: ChatBuild }) {
  const priced = toPriced(build);
  const { assembly, grand, unpriced } = priceSummary(priced, build.partsTotalRupees);
  const featured = /recommend/i.test(build.label);
  return (
    <div className={`overflow-hidden rounded-2xl border bg-surface ${featured ? "border-accent ring-1 ring-accent" : "border-border"}`}>
      <div className={`flex items-baseline justify-between gap-3 px-3 py-2 ${featured ? "bg-accent-tint" : "bg-surface-2"}`}>
        <span className={`text-xs font-bold tracking-wide uppercase ${featured ? "text-accent-text" : "text-muted"}`}>{build.label}</span>
        <span className="font-display text-sm font-bold tabular-nums">{formatINR(grand)}</span>
      </div>
      <ul className="divide-y divide-border text-[13px]">
        {build.parts.map((p) => (
          <li key={p.category} className="flex items-start gap-3 px-3 py-2">
            <span className="w-16 shrink-0 text-dim">{CATEGORY_META[p.category].short}</span>
            <span className="min-w-0 flex-1 leading-snug">{p.name}</span>
            <span className="shrink-0 tabular-nums">{p.priceRupees == null ? "—" : formatINR(p.priceRupees)}</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-border px-3 py-2 text-xs text-muted">
        Total includes ₹{assembly.toLocaleString("en-IN")} assembly{unpriced ? ` · ${unpriced} part${unpriced === 1 ? "" : "s"} priced on request` : ""}
      </p>
      <div className="grid grid-cols-3 gap-1.5 p-2">
        <a
          href={whatsappWith(buildMessage(priced, build.partsTotalRupees))}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-2 py-2 text-xs font-semibold text-white hover:bg-[#1fbe5b]"
        >
          <WhatsAppIcon className="size-3.5" /> Send
        </a>
        <Link href={`/advanced?${buildQuery(priced)}`} className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold">
          <SlidersHorizontal className="size-3.5" aria-hidden /> Edit
        </Link>
        <a href={quotePath(priced)} target="_blank" rel="noopener" className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold">
          <FileText className="size-3.5" aria-hidden /> PDF
        </a>
      </div>
    </div>
  );
}

function ChatContact({ message, question, onSent }: { message: Message; question?: string; onSent: () => void }) {
  const build = message.builds?.findLast((b) => /recommend/i.test(b.label)) ?? message.builds?.at(-1);
  return (
    <CallMeBack
      source="chat"
      label="Want us to message you? Add your number"
      note={question ? `Asked the chatbot: "${question.slice(0, 400)}"` : undefined}
      details={build ? buildLeadDetails(toPriced(build), build.partsTotalRupees, `Chat build: ${build.label}`.slice(0, 120), window.location.origin) : undefined}
      onSent={onSent}
      className="mt-2"
    />
  );
}

const LABELS = ["Ask about your PC", "Need a build?", "Check a price"];

function RobotIcon() {
  return (
    <svg viewBox="0 0 24 24" className="bot size-[22px]" fill="none" aria-hidden>
      <path d="M8.4 2.6a5 5 0 0 1 7.2 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="bot-signal" />
      <path d="M8.4 2.6a5 5 0 0 1 7.2 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="bot-signal" style={{ animationDelay: "0.9s" }} />
      <g className="bot-head">
        <line x1="12" y1="4.4" x2="12" y2="6.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="4" r="1.4" fill="currentColor" className="bot-light" />
        <rect x="4.6" y="6.4" width="14.8" height="12" rx="4" stroke="currentColor" strokeWidth="1.9" />
        <rect x="2.4" y="10.2" width="2" height="4.4" rx="1" fill="currentColor" />
        <rect x="19.6" y="10.2" width="2" height="4.4" rx="1" fill="currentColor" />
        <g className="bot-eyes">
          <circle cx="9.4" cy="11.6" r="1.55" fill="currentColor" className="bot-eye" />
          <circle cx="14.6" cy="11.6" r="1.55" fill="currentColor" className="bot-eye" />
        </g>
        <rect x="9.6" y="14.9" width="4.8" height="1.4" rx="0.7" fill="currentColor" className="bot-mouth" />
      </g>
    </svg>
  );
}

function ChatLauncher({ raised, quiet, onOpen }: { raised: boolean; quiet: boolean; onOpen: () => void }) {
  const [label, setLabel] = useState(0);
  const [expanded, setExpanded] = useState(!quiet);

  useEffect(() => {
    if (quiet) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ticks = 0;
    const rotate = still
      ? 0
      : window.setInterval(() => {
          ticks++;
          setLabel(ticks % LABELS.length);
        }, 3200);
    const shrink = window.setTimeout(() => {
      window.clearInterval(rotate);
      setExpanded(false);
    }, 10_000);
    const onScroll = () => {
      if (window.scrollY < 400) return;
      window.clearInterval(rotate);
      setExpanded(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearInterval(rotate);
      window.clearTimeout(shrink);
      window.removeEventListener("scroll", onScroll);
    };
  }, [quiet]);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Chat with our PC assistant"
      title="Chat with our PC assistant"
      style={quiet ? { animationDelay: "0s" } : undefined}
      className={`chat-launcher group right-4 z-40 inline-flex h-14 min-w-14 items-center justify-center rounded-full bg-navy px-[18px] text-sm font-semibold text-white sm:right-6 ${
        raised ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6" : "bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:bottom-6"
      }`}
    >
      <span className="-ml-2 grid size-10 shrink-0 place-items-center rounded-full bg-gold text-navy shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]">
        <RobotIcon />
      </span>
      <span
        aria-hidden
        className={`grid overflow-hidden transition-[max-width,opacity,margin] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
          expanded ? "ml-2.5 max-w-[180px] opacity-100" : "ml-0 max-w-0 opacity-0 pointer-fine:group-hover:ml-2.5 pointer-fine:group-hover:max-w-[180px] pointer-fine:group-hover:opacity-100"
        }`}
      >
        {LABELS.map((text, i) => (
          <span
            key={text}
            className={`chat-label col-start-1 row-start-1 whitespace-nowrap ${
              i === label ? "translate-y-0 opacity-100" : i === (label + LABELS.length - 1) % LABELS.length ? "-translate-y-3 opacity-0" : "translate-y-3 opacity-0"
            }`}
          >
            {text}
          </span>
        ))}
      </span>
    </button>
  );
}

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const [messages, setMessages] = useState<Message[]>(readSaved);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [numberGivenAt, setNumberGivenAt] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const small = window.matchMedia("(max-width: 639px)").matches;
    const previous = document.body.style.overflow;
    if (small) document.body.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/quote")) return null;

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const history: Message[] = [...messages.filter((m) => !m.failed), { role: "user", content }];
    setMessages(history);
    setDraft("");
    setBusy(true);
    try {
      const res = await sendChat(history.map(({ role, content }) => ({ role, content })));
      if (res.contactSaved) setNumberGivenAt(-1);
      setMessages([...history, { role: "assistant", content: res.reply, builds: res.builds, choices: res.choices }]);
    } catch (err) {
      const message = err instanceof Error && !/aborted|timeout/i.test(err.message) ? err.message : "That took too long. Please try again.";
      setMessages([...history, { role: "assistant", content: message, failed: true }]);
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(draft);
    }
  }

  const raised = pathname.startsWith("/advanced");

  return (
    <div className="no-print">
      {!open && (
        <ChatLauncher
          raised={raised}
          quiet={opened}
          onOpen={() => {
            setOpen(true);
            setOpened(true);
          }}
        />
      )}

      {open && (
        <section
          aria-label="Chat with Digibuggy"
          className="menu-in fixed inset-0 z-50 flex flex-col bg-background sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(660px,calc(100svh-3rem))] sm:w-[400px] sm:overflow-hidden sm:rounded-3xl sm:border sm:border-border sm:shadow-[0_30px_80px_-24px_rgb(0_0_0/0.5)]"
        >
          <header className="flex items-center gap-3 border-b border-border px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
            <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-ink">
              <MessageSquareText className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold">Digibuggy PC assistant</p>
              <p className="text-xs text-muted">Live prices and stock from our store</p>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={() => setMessages([])} className="rounded-full px-2.5 py-1 text-xs font-medium text-muted hover:bg-surface-2 hover:text-foreground">
                New chat
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid size-9 place-items-center rounded-full hover:bg-surface-2">
              <X className="size-5" aria-hidden />
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
            {messages.length === 0 ? (
              <div>
                <p className="font-display text-xl font-bold tracking-tight">What are you building?</p>
                <p className="mt-1.5 text-sm text-muted">
                  Tell me what you&apos;ll use the PC for and your budget. I&apos;ll suggest parts that fit together, with today&apos;s prices.
                </p>
                <div className="mt-5 flex flex-col items-start gap-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-2xl border border-border bg-surface px-3.5 py-2 text-left text-sm transition-colors hover:border-border-strong hover:bg-surface-2"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="space-y-3">
                {messages.map((m, i) => (
                  <li key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                    {m.role === "user" ? (
                      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-3.5 py-2 text-sm whitespace-pre-wrap text-background">{m.content}</p>
                    ) : (
                      <div className="max-w-[92%]">
                        <p
                          className={`rounded-2xl rounded-bl-md px-3.5 py-2 text-sm whitespace-pre-wrap ${
                            m.failed ? "bg-error/10 text-error" : "bg-surface-2"
                          }`}
                        >
                          {m.content}
                        </p>
                        {m.failed && (
                          <a href={whatsappWith(chatFallbackText(messages[i - 1]?.role === "user" ? messages[i - 1]!.content : undefined))} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-ok hover:underline">
                            <WhatsAppIcon className="size-3.5" /> Ask us on WhatsApp instead
                          </a>
                        )}
                        {m.builds && m.builds.length > 0 && <BuildCards builds={m.builds} />}
                        {(m.failed || Boolean(m.builds?.length)) && (numberGivenAt === i || (numberGivenAt == null && i === messages.length - 1 && !busy)) && (
                          <ChatContact message={m} question={messages.findLast((x, n) => n < i && x.role === "user")?.content} onSent={() => setNumberGivenAt(i)} />
                        )}
                        {i === messages.length - 1 && !busy && m.choices && m.choices.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {m.choices.map((choice) => (
                              <button
                                key={choice}
                                type="button"
                                onClick={() => void send(choice)}
                                className="rounded-full border border-accent/50 bg-accent-tint px-3 py-1.5 text-[13px] font-medium text-accent-text transition-colors hover:border-accent"
                              >
                                {choice}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                ))}
                {busy && (
                  <li aria-label="Assistant is typing" className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-surface-2 px-4 py-3">
                    {[0, 150, 300].map((d) => (
                      <span key={d} className="size-1.5 animate-bounce rounded-full bg-dim" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </li>
                )}
              </ol>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
            className="border-t border-border px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-border bg-surface p-1.5 pl-3.5 focus-within:border-border-strong">
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={2000}
                placeholder="Ask about parts, prices or a build…"
                aria-label="Your message"
                className="field-sizing-content max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base outline-none placeholder:text-dim sm:text-sm"
              />
              <button
                type="submit"
                disabled={!draft.trim() || busy}
                aria-label="Send"
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-background transition-opacity disabled:opacity-30"
              >
                <ArrowUp className="size-4" aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-dim">AI can make mistakes. Prices are confirmed at the store.</p>
          </form>
        </section>
      )}
    </div>
  );
}
