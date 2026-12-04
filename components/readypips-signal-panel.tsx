"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  Loader2,
  RefreshCw,
  Target,
  Copy,
  Check,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Signal = {
  type: "buy" | "sell" | "buy_close" | "sell_close";
  price: number;
  tpLevel?: number;
  slLevel?: number;
  patterns?: { name: string; type: string }[];
  message: string;
  time?: number;
  outcome?: "tp" | "sl" | "open";
};

function fmt(n: number | undefined | null) {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 100) return n.toFixed(2);
  if (Math.abs(n) >= 1) return n.toFixed(4);
  return n.toFixed(6);
}

function fmtTime(t?: number) {
  if (!t) return "";
  try {
    return new Date(t).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function ReadyPipsSignalPanel({ symbol }: { symbol: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [latest, setLatest] = useState<Signal | null>(null);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [lastPrice, setLastPrice] = useState<number | null>(null);
  const [source, setSource] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/signals/analyze?symbol=${encodeURIComponent(symbol)}&chart=0`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed");
      setLatest(data.latestSignal || null);
      setSignals(Array.isArray(data.signals) ? data.signals : []);
      setLastPrice(data.lastPrice ?? null);
      setSource(data.source || "");
    } catch (e: any) {
      setError(e?.message || "Could not load signals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [symbol]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setError("Could not copy to clipboard");
    }
  };

  // ReadyPips indicator history only: entry signals (buy/sell), newest first
  const history = useMemo(() => {
    return signals
      .filter((s) => s.type === "buy" || s.type === "sell")
      .slice()
      .sort((a, b) => (b.time || 0) - (a.time || 0));
  }, [signals]);

  const isBuy = latest?.type === "buy";
  const isSell = latest?.type === "sell";

  return (
    <div className="mt-4 space-y-3">
      <div
        className={`rounded-2xl border p-4 ${
          isBuy
            ? "border-green-500/50 bg-green-500/10"
            : isSell
            ? "border-red-500/50 bg-red-500/10"
            : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {loading ? (
              <Loader2 className="mt-0.5 h-8 w-8 animate-spin text-gray-400" />
            ) : isBuy ? (
              <ArrowUpCircle className="h-8 w-8 text-green-500" />
            ) : isSell ? (
              <ArrowDownCircle className="h-8 w-8 text-red-500" />
            ) : (
              <Target className="h-8 w-8 text-gray-400" />
            )}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                ReadyPips indicator · Free
              </p>
              <h3 className="text-xl font-black tracking-tight">
                {loading
                  ? "Scanning market…"
                  : isBuy
                  ? "BUY ZONE"
                  : isSell
                  ? "SELL ZONE"
                  : "No active entry — watching patterns"}
              </h3>
              {latest && (
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {latest.message} @{" "}
                  <span className="font-bold">{fmt(latest.price)}</span>
                </p>
              )}
              {lastPrice != null && (
                <p className="mt-0.5 text-xs text-gray-500">
                  Last price: {fmt(lastPrice)}
                  {source ? ` · ${source}` : ""}
                </p>
              )}
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={load}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {latest && (isBuy || isSell) && (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Entry
                </p>
                <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                  {fmt(latest.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText("entry", fmt(latest.price))}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                {copiedKey === "entry" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "entry" ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-3 py-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-green-600 dark:text-green-400">
                  Take profit
                </p>
                <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                  {fmt(latest.tpLevel)}
                </p>
              </div>
              <button
                type="button"
                disabled={latest.tpLevel == null}
                onClick={() =>
                  latest.tpLevel != null && copyText("tp", fmt(latest.tpLevel))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-40"
              >
                {copiedKey === "tp" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "tp" ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                  Stop loss
                </p>
                <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                  {fmt(latest.slLevel)}
                </p>
              </div>
              <button
                type="button"
                disabled={latest.slLevel == null}
                onClick={() =>
                  latest.slLevel != null && copyText("sl", fmt(latest.slLevel))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-40"
              >
                {copiedKey === "sl" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "sl" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}

        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      </div>

      {/* ReadyPips indicator past history only */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900">
          <History className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
            ReadyPips indicator · past history
          </span>
          <span className="ml-auto text-[10px] font-semibold text-gray-400">
            {history.length} signal{history.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading && history.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading indicator history…
          </div>
        ) : history.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-gray-500">
            No ReadyPips indicator entries in this window yet.
          </p>
        ) : (
          <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
            {history.map((s, i) => (
              <li
                key={`${s.type}-${s.time}-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <span
                  className={`min-w-[3.5rem] font-black ${
                    s.type === "buy" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {s.type.toUpperCase()}
                </span>
                <span className="flex-1 truncate text-gray-700 dark:text-gray-300">
                  {s.message}
                </span>
                <span className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {fmt(s.price)}
                </span>
                {s.tpLevel != null && (
                  <span className="text-[10px] font-bold text-green-600">
                    TP {fmt(s.tpLevel)}
                  </span>
                )}
                {s.slLevel != null && (
                  <span className="text-[10px] font-bold text-red-600">
                    SL {fmt(s.slLevel)}
                  </span>
                )}
                <span className="w-full text-[10px] text-gray-400 sm:w-auto">
                  {fmtTime(s.time)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
