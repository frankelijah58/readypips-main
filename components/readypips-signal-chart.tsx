"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Loader2,
  RefreshCw,
  Timer,
  Target,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

type Signal = {
  type: "buy" | "sell" | "buy_close" | "sell_close";
  price: number;
  tpLevel?: number;
  slLevel?: number;
  message: string;
  time?: number;
  outcome?: "tp" | "sl" | "open";
};

type Stats = {
  totalEntries: number;
  closedTrades: number;
  wins: number;
  losses: number;
  winRate: number | null;
  openTrades: number;
};

type Timing = {
  fetchMs: number;
  analyzeMs: number;
  totalMs: number;
};

function fmt(n: number | undefined | null) {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 100) return n.toFixed(2);
  if (Math.abs(n) >= 1) return n.toFixed(4);
  return n.toFixed(6);
}

export function ReadyPipsSignalChart({ symbol }: { symbol: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [timing, setTiming] = useState<Timing | null>(null);
  const [latest, setLatest] = useState<Signal | null>(null);
  const [source, setSource] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/signals/analyze?symbol=${encodeURIComponent(symbol)}&chart=1`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed");
      setCandles(data.candles || []);
      setSignals(data.signals || []);
      setStats(data.stats || null);
      setTiming(data.timing || null);
      setLatest(data.latestSignal || null);
      setSource(data.source || "");
    } catch (e: any) {
      setError(e?.message || "Could not load chart signals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 45_000);
    return () => clearInterval(id);
  }, [symbol]);

  const entrySignals = useMemo(
    () => signals.filter((s) => (s.type === "buy" || s.type === "sell") && s.time),
    [signals]
  );

  const series = useMemo(() => {
    const ohlc = candles.map((c) => ({
      x: new Date(c.time),
      y: [c.open, c.high, c.low, c.close],
    }));
    return [{ name: "Price", type: "candlestick", data: ohlc }];
  }, [candles]);

  const options = useMemo(() => {
    const pointAnnotations = entrySignals.map((s) => ({
      x: new Date(s.time!).getTime(),
      y: s.price,
      marker: {
        size: 8,
        fillColor: s.type === "buy" ? "#22c55e" : "#ef4444",
        strokeColor: "#ffffff",
        strokeWidth: 2,
        shape: "circle",
      },
      label: {
        borderColor: s.type === "buy" ? "#22c55e" : "#ef4444",
        offsetY: s.type === "buy" ? 24 : -18,
        style: {
          color: "#fff",
          background: s.type === "buy" ? "#16a34a" : "#dc2626",
          fontSize: "11px",
          fontWeight: 700,
        },
        text: s.type === "buy" ? "BUY" : "SELL",
      },
    }));

    const yAnnotations: any[] = [];
    if (latest?.tpLevel != null) {
      yAnnotations.push({
        y: latest.tpLevel,
        borderColor: "#22c55e",
        strokeDashArray: 4,
        label: {
          text: `TP ${fmt(latest.tpLevel)}`,
          style: {
            color: "#fff",
            background: "#16a34a",
            fontSize: "10px",
            fontWeight: 700,
          },
        },
      });
    }
    if (latest?.slLevel != null) {
      yAnnotations.push({
        y: latest.slLevel,
        borderColor: "#ef4444",
        strokeDashArray: 4,
        label: {
          text: `SL ${fmt(latest.slLevel)}`,
          style: {
            color: "#fff",
            background: "#dc2626",
            fontSize: "10px",
            fontWeight: 700,
          },
        },
      });
    }
    if (latest?.price != null && (latest.type === "buy" || latest.type === "sell")) {
      yAnnotations.push({
        y: latest.price,
        borderColor: "#3b82f6",
        strokeDashArray: 2,
        label: {
          text: `ENTRY ${fmt(latest.price)}`,
          style: {
            color: "#fff",
            background: "#2563eb",
            fontSize: "10px",
            fontWeight: 700,
          },
        },
      });
    }

    return {
      chart: {
        type: "candlestick",
        background: "transparent",
        toolbar: { show: true },
        animations: { enabled: false },
        fontFamily: "inherit",
      },
      theme: { mode: "dark" },
      title: {
        text:
          entrySignals.length > 0
            ? `ReadyPips · ${entrySignals.length} signal(s) marked`
            : "ReadyPips · scanning for patterns…",
        style: { color: "#e5e7eb", fontSize: "13px" },
      },
      xaxis: {
        type: "datetime",
        labels: { style: { colors: "#9ca3af" } },
      },
      yaxis: {
        tooltip: { enabled: true },
        labels: {
          style: { colors: "#9ca3af" },
          formatter: (v: number) => fmt(v),
        },
      },
      grid: { borderColor: "#1f2937" },
      plotOptions: {
        candlestick: {
          colors: {
            upward: "#22c55e",
            downward: "#ef4444",
          },
        },
      },
      annotations: {
        points: pointAnnotations,
        yaxis: yAnnotations,
      },
      tooltip: {
        theme: "dark",
      },
    } as any;
  }, [entrySignals, latest]);

  const isBuy = latest?.type === "buy";
  const isSell = latest?.type === "sell";

  return (
    <div className="mt-4 space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            <Timer className="h-3.5 w-3.5" /> Speed
          </div>
          <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">
            {timing ? `${timing.totalMs} ms` : "—"}
          </p>
          <p className="text-[10px] text-gray-500">
            {timing
              ? `fetch ${timing.fetchMs}ms · analyze ${timing.analyzeMs}ms`
              : "waiting"}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            <Target className="h-3.5 w-3.5" /> Win rate
          </div>
          <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">
            {stats?.winRate != null ? `${stats.winRate}%` : "—"}
          </p>
          <p className="text-[10px] text-gray-500">
            {stats
              ? `${stats.wins}W / ${stats.losses}L · ${stats.closedTrades} closed`
              : "no closed trades"}
          </p>
        </div>
        <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-green-600">
            <TrendingUp className="h-3.5 w-3.5" /> Markers
          </div>
          <p className="mt-1 text-lg font-black text-green-700 dark:text-green-400">
            {entrySignals.length}
          </p>
          <p className="text-[10px] text-gray-500">
            open trades: {stats?.openTrades ?? 0}
          </p>
        </div>
        <div
          className={`rounded-xl border p-3 ${
            isBuy
              ? "border-green-500/40 bg-green-500/10"
              : isSell
              ? "border-red-500/40 bg-red-500/10"
              : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
            Latest
          </div>
          <p
            className={`mt-1 text-lg font-black ${
              isBuy
                ? "text-green-600"
                : isSell
                ? "text-red-600"
                : "text-gray-500"
            }`}
          >
            {loading ? "…" : isBuy ? "BUY" : isSell ? "SELL" : "WAIT"}
          </p>
          <p className="truncate text-[10px] text-gray-500">
            {latest?.message || source || "—"}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-[#0b0f14] dark:border-gray-800">
        <div className="flex items-center justify-between border-b border-gray-800 px-4 py-2">
          <p className="text-xs font-bold text-gray-300">
            Free indicator on chart · green BUY · red SELL · blue ENTRY · TP/SL lines
          </p>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 text-gray-300 hover:text-white"
            onClick={load}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh
          </Button>
        </div>

        {error && <p className="px-4 py-3 text-sm text-red-400">{error}</p>}

        {loading && candles.length === 0 ? (
          <div className="flex h-[360px] items-center justify-center text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Running Pine logic on live candles…
          </div>
        ) : candles.length > 0 ? (
          <div className="p-2">
            <Chart
              options={options}
              series={series as any}
              type="candlestick"
              height={400}
              width="100%"
            />
          </div>
        ) : (
          <div className="flex h-[200px] items-center justify-center text-sm text-gray-500">
            No candle data for this symbol
          </div>
        )}

        {entrySignals.length === 0 && !loading && candles.length > 0 && (
          <p className="border-t border-gray-800 px-4 py-2 text-center text-xs text-gray-500">
            No BUY/SELL markers in this window yet — patterns still forming. Try BTC/USDT or another pair.
          </p>
        )}
      </div>
    </div>
  );
}
