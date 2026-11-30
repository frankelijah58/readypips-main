"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  Loader2,
  RefreshCw,
  Target,
  Shield,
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

export function ReadyPipsSignalPanel({ symbol }: { symbol: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [latest, setLatest] = useState<Signal | null>(null);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [lastPrice, setLastPrice] = useState<number | null>(null);
  const [source, setSource] = useState<string>("");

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
                  {latest.message} @ {" "}
                  <span className="font-bold">{latest.price}</span>
                </p>
              )}
              {lastPrice != null && (
                <p className="mt-0.5 text-xs text-gray-500">
                  Last price: {lastPrice} · Source: {source}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {latest?.tpLevel != null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-green-600/15 px-2.5 py-1 text-xs font-bold text-green-700 dark:text-green-300">
                <Target className="h-3.5 w-3.5" /> TP {latest.tpLevel.toFixed(4)}
              </span>
            )}
            {latest?.slLevel != null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-red-600/15 px-2.5 py-1 text-xs font-bold text-red-700 dark:text-red-300">
                <Shield className="h-3.5 w-3.5" /> SL {latest.slLevel.toFixed(4)}
              </span>
            )}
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
        </div>
        {error && (
          <p className="mt-2 text-xs text-red-500">{error}</p>
        )}
      </div>

      {signals.length > 0 && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          <div className="border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:bg-gray-900">
            Recent signals on chart pair
          </div>
          <ul className="divide-y divide-gray-100 dark:divide-gray-800 max-h-48 overflow-y-auto">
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
                <span className="text-gray-700 dark:text-gray-300">{s.message}</span>
                <span className="font-mono text-xs text-gray-500">{s.price}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
