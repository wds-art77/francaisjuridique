"use client";

import { useRef, useState, type FormEvent } from "react";
import { TUTOR_MODES, type TutorMode, type TutorReply } from "@/lib/ai/schema";
import type { Dictionary } from "@/lib/i18n";

type Labels = Dictionary["tutor"];
type Entry = { role: "user"; text: string } | { role: "assistant"; reply: TutorReply };

// The conversation lives only in this component's memory. Nothing is stored
// in the browser or on the server; closing the page discards it.
export function TutorChat({ labels }: { labels: Labels }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [mode, setMode] = useState<TutorMode>("explain_term");
  const [dutchHelp, setDutchHelp] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnsLeft, setTurnsLeft] = useState<number | null>(null);
  const liveRef = useRef<HTMLDivElement>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    const history = entries.slice(-8).map((entry) =>
      entry.role === "user"
        ? { role: "user" as const, text: entry.text }
        : { role: "assistant" as const, text: entry.reply.replyFr.slice(0, 2000) },
    );
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, message: text, dutchHelp, history }),
      });
      const data = (await response.json()) as { reply?: TutorReply; turnsLeft?: number; code?: string };
      if (!response.ok || !data.reply) {
        const known = labels.errors as Record<string, string>;
        setError(known[data.code ?? ""] ?? labels.errors.generic);
      } else {
        setEntries((list) => [...list, { role: "user", text }, { role: "assistant", reply: data.reply! }]);
        setTurnsLeft(data.turnsLeft ?? null);
        setMessage("");
        liveRef.current?.focus();
      }
    } catch {
      setError(labels.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 max-w-3xl">
      <div ref={liveRef} tabIndex={-1} aria-live="polite" className="space-y-4">
        {entries.length === 0 ? <p className="text-muted">{labels.empty}</p> : null}
        {entries.map((entry, index) =>
          entry.role === "user" ? (
            <div key={index} className="rounded-md border border-rule bg-ivory p-4">
              <p className="text-sm font-semibold">{labels.you}</p>
              <p className="whitespace-pre-wrap">{entry.text}</p>
            </div>
          ) : (
            <div key={index} className="rounded-md border border-rule bg-white p-4">
              <p className="text-sm font-semibold">{labels.tutorName}</p>
              <p lang="fr-BE" className="mt-1 whitespace-pre-wrap font-serif text-lg">
                {entry.reply.replyFr}
              </p>
              {entry.reply.explanationNl ? (
                <div className="mt-3">
                  <p className="text-sm font-semibold">{labels.explanation}</p>
                  <p lang="nl-BE" className="whitespace-pre-wrap">
                    {entry.reply.explanationNl}
                  </p>
                </div>
              ) : null}
              {entry.reply.hints.length > 0 ? (
                <div className="mt-3">
                  <p className="text-sm font-semibold">{labels.hints}</p>
                  <ul lang="fr-BE" className="list-disc pl-5">
                    {entry.reply.hints.map((hint, i) => (
                      <li key={i}>{hint}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {entry.reply.languageSuggestions.length > 0 ? (
                <div className="mt-3">
                  <p className="text-sm font-semibold">{labels.suggestions}</p>
                  <ul className="space-y-2">
                    {entry.reply.languageSuggestions.map((s, i) => (
                      <li key={i} className="border-l-4 border-gold pl-3">
                        <p>
                          {labels.insteadOf}: <span lang="fr-BE">{s.original}</span>
                        </p>
                        <p>
                          {labels.alternative}: <strong lang="fr-BE">{s.alternative}</strong>
                        </p>
                        <p lang="nl-BE" className="text-sm">
                          {s.explanationNl}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="mt-3 text-sm text-muted">{labels.status[entry.reply.evidenceStatus]}</p>
              <p className="text-sm text-muted">{labels.report}</p>
            </div>
          ),
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-6 rounded-md border border-rule bg-white p-5">
        <label htmlFor="mode" className="block font-semibold">
          {labels.modeLabel}
        </label>
        <select
          id="mode"
          value={mode}
          onChange={(e) => setMode(e.target.value as TutorMode)}
          className="mt-1 min-h-11 w-full rounded border border-muted bg-white px-2"
        >
          {TUTOR_MODES.map((m) => (
            <option key={m} value={m}>
              {labels.modes[m]}
            </option>
          ))}
        </select>
        <label className="mt-3 flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={dutchHelp}
            onChange={(e) => setDutchHelp(e.target.checked)}
            className="h-5 w-5 accent-navy"
          />
          {labels.dutchHelp}
        </label>
        <label htmlFor="message" className="mt-3 block font-semibold">
          {labels.messageLabel}
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1500}
          rows={4}
          required
          className="mt-1 w-full rounded border border-muted bg-white p-2"
        />
        {error ? (
          <p role="alert" className="mt-3 border-l-4 border-gold pl-3 font-semibold">
            {error}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded bg-navy px-5 font-semibold text-ivory hover:bg-ink disabled:opacity-60"
          >
            {busy ? labels.sending : labels.send}
          </button>
          {turnsLeft !== null ? (
            <p className="text-sm text-muted">
              {labels.turnsLeft}: {turnsLeft}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
