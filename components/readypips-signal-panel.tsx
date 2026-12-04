"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, History } from "lucide-react";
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
  const [signals, setSignals] = useState<Signal[]>([]);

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
      setSignals(Array.isArray(data.signals) ? data.signals : []);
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

  // ReadyPips indicator history only: entry signals (buy/sell), newest first
  const history = useMemo(() => {
    return signals
      .filter((s) => s.type === "buy" || s.type === "sell")
      .slice()
      .sort((a, b) => (b.time || 0) - (a.time || 0));
  }, [signals]);

  return (
    <div className="mt-4">
      <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900">
          <History className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
            ReadyPips indicator · past history
          </span>
          <span className="ml-auto text-[10px] font-semibold text-gray-400">
            {history.length} signal{history.length === 1 ? "" : "s"}
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={load}
            disabled={loading}
            className="h-7 gap-1 px-2 text-xs"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {error && (
          <p className="px-4 py-2 text-xs text-red-500">{error}</p>
        )}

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
