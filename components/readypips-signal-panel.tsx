"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  Loader2,
  RefreshCw,
  Target,
  Shield,
  Copy,
  Check,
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
};

function fmt(n: number | undefined | null) {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 100) return n.toFixed(2);
  if (Math.abs(n) >= 1) return n.toFixed(4);
  return n.toFixed(6);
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
        `/api/signals/analyze?symbol=${encodeURIComponent(symbol)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed");
      setLatest(data.latestSignal || null);
      setSignals(data.signals || []);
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

  const isBuy = latest?.type === "buy";
  const isSell = latest?.type === "sell";
  const side = isBuy ? "BUY" : isSell ? "SELL" : null;

  const fullTradeText =
    latest && side
      ? [
          `ReadyPips ${side}`,
          `Symbol: ${symbol}`,
          `Entry: ${fmt(latest.price)}`,
          latest.tpLevel != null ? `TP: ${fmt(latest.tpLevel)}` : null,
          latest.slLevel != null ? `SL: ${fmt(latest.slLevel)}` : null,
          latest.message ? `Note: ${latest.message}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      : "";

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
                ReadyPips indicator · Free for everyone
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
                  Last price: {fmt(lastPrice)} · Source: {source}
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

        {/* Copyable Entry / TP / SL */}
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
                  latest.tpLevel != null &&
                  copyText("tp", fmt(latest.tpLevel))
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
                  latest.slLevel != null &&
                  copyText("sl", fmt(latest.slLevel))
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

        {latest && (isBuy || isSell) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText("all", fullTradeText)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
            >
              {copiedKey === "all" ? (
                <Check className="h-3.5 w-3.5 text-green-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === "all" ? "Trade levels copied" : "Copy all (Entry + TP + SL)"}
            </button>
            {latest.tpLevel != null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-green-600/15 px-2.5 py-1 text-xs font-bold text-green-700 dark:text-green-300">
                <Target className="h-3.5 w-3.5" /> TP {fmt(latest.tpLevel)}
              </span>
            )}
            {latest.slLevel != null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-red-600/15 px-2.5 py-1 text-xs font-bold text-red-700 dark:text-red-300">
                <Shield className="h-3.5 w-3.5" /> SL {fmt(latest.slLevel)}
              </span>
            )}
          </div>
        )}

        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      </div>

      {signals.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
          <div className="border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:bg-gray-900">
            Recent signals on chart pair
          </div>
          <ul className="max-h-48 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
            {[...signals].reverse().map((s, i) => (
              <li
                key={`${s.type}-${s.time}-${i}`}
                className="flex items-center justify-between gap-3 px-4 py-2 text-sm"
              >
                <span
                  className={`font-bold ${
                    s.type === "buy"
                      ? "text-green-600"
                      : s.type === "sell"
                      ? "text-red-600"
                      : "text-gray-500"
                  }`}
                >
                  {s.type.replace("_", " ").toUpperCase()}
                </span>
                <span className="truncate text-gray-700 dark:text-gray-300">
                  {s.message}
                </span>
                <span className="font-mono text-xs text-gray-500">
                  {fmt(s.price)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
