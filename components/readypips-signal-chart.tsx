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

  const series = useMemo(() => {
    const ohlc = candles.map((c) => ({
      x: new Date(c.time),
      y: [c.open, c.high, c.low, c.close],
    }));

    const buys = signals
      .filter((s) => s.type === "buy" && s.time)
      .map((s) => ({ x: new Date(s.time!), y: s.price }));

    const sells = signals
      .filter((s) => s.type === "sell" && s.time)
      .map((s) => ({ x: new Date(s.time!), y: s.price }));

    return [
      { name: "Price", type: "candlestick", data: ohlc },
      { name: "BUY", type: "scatter", data: buys },
      { name: "SELL", type: "scatter", data: sells },
    ];
  }, [candles, signals]);

  const options = useMemo(
    () =>
      ({
        chart: {
          type: "candlestick" as const,
          background: "transparent",
          toolbar: { show: true },
          animations: { enabled: false },
          fontFamily: "inherit",
        },
        theme: { mode: "dark" as const },
        title: {
          text: "ReadyPips BUY / SELL (Pine logic)",
          style: { color: "#e5e7eb", fontSize: "13px" },
        },
        xaxis: {
          type: "datetime" as const,
          labels: { style: { colors: "#9ca3af" } },
        },
        yaxis: {
          tooltip: { enabled: true },
          labels: {
            style: { colors: "#9ca3af" },
            formatter: (v: number) =>
              typeof v === "number"
                ? v > 100
                  ? v.toFixed(2)
                  : v.toFixed(5)
                : String(v),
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
        stroke: { width: [1, 0, 0] },
        markers: {
          size: [0, 10, 10],
          shape: "triangle" as const,
          colors: ["#64748b", "#22c55e", "#ef4444"],
          strokeWidth: 0,
          hover: { sizeOffset: 2 },
        },
        legend: {
          labels: { colors: "#d1d5db" },
        },
        tooltip: {
          shared: true,
          theme: "dark",
        },
        colors: ["#64748b", "#22c55e", "#ef4444"],
      }) as any,
    []
  );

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
            <TrendingUp className="h-3.5 w-3.5" /> Entries
          </div>
          <p className="mt-1 text-lg font-black text-green-700 dark:text-green-400">
            {stats?.totalEntries ?? 0}
          </p>
          <p className="text-[10px] text-gray-500">
            open: {stats?.openTrades ?? 0}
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
            {loading
              ? "…"
              : isBuy
              ? "BUY"
              : isSell
              ? "SELL"
              : "WAIT"}
          </p>
          <p className="truncate text-[10px] text-gray-500">
            {latest?.message || source || "—"}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-[#0b0f14] dark:border-gray-800">
        <div className="flex items-center justify-between border-b border-gray-800 px-4 py-2">
          <p className="text-xs font-bold text-gray-300">
            Indicator on chart · green ▲ BUY · red ▼ SELL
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

        {error && (
          <p className="px-4 py-3 text-sm text-red-400">{error}</p>
        )}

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
              height={380}
              width="100%"
            />
          </div>
        ) : (
          <div className="flex h-[200px] items-center justify-center text-sm text-gray-500">
            No candle data for this symbol
          </div>
        )}
      </div>
    </div>
  );
}
