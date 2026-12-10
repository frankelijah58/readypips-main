"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Bell, BellOff, Loader2, RefreshCw } from "lucide-react";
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
};

function fmt(n: number | undefined | null) {
  if (n == null || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 100) return n.toFixed(2);
  if (Math.abs(n) >= 1) return n.toFixed(4);
  return n.toFixed(6);
}

function signalKey(s: Signal) {
  return `${s.type}:${s.time}:${s.price}`;
}

export function ReadyPipsIndicatorChart({ symbol }: { symbol: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [latest, setLatest] = useState<Signal | null>(null);
  const [notifyOn, setNotifyOn] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">(
    "default"
  );
  const seenRef = useRef<Set<string>>(new Set());
  const primedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPerm("unsupported");
      return;
    }
    setPerm(Notification.permission);
    setNotifyOn(Notification.permission === "granted");
  }, []);

  const requestNotify = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const p = await Notification.requestPermission();
    setPerm(p);
    setNotifyOn(p === "granted");
  };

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

      const nextSignals: Signal[] = Array.isArray(data.signals)
        ? data.signals
        : [];
      const entries = nextSignals.filter(
        (s) => s.type === "buy" || s.type === "sell"
      );

      // Browser notifications for new entry signals
      if (primedRef.current && notifyOn && perm === "granted") {
        for (const s of entries) {
          const k = signalKey(s);
          if (!seenRef.current.has(k)) {
            try {
              new Notification(`ReadyPips ${s.type.toUpperCase()}`, {
                body: `${s.message} @ ${fmt(s.price)} · ${symbol}`,
                tag: k,
                icon: "/readypips_ico.png",
              });
            } catch {
              /* ignore */
            }
          }
        }
      }

      // Prime seen set after first successful load (avoid spam on page open)
      if (!primedRef.current) {
        for (const s of entries) seenRef.current.add(signalKey(s));
        primedRef.current = true;
      } else {
        for (const s of entries) seenRef.current.add(signalKey(s));
      }

      setCandles(data.candles || []);
      setSignals(nextSignals);
      setLatest(data.latestSignal || null);
    } catch (e: any) {
      setError(e?.message || "Could not load indicator chart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    primedRef.current = false;
    seenRef.current = new Set();
    load();
    const id = setInterval(load, 45_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, notifyOn, perm]);

  const entrySignals = useMemo(
    () =>
      signals.filter(
        (s) => (s.type === "buy" || s.type === "sell") && s.time
      ),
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
    const points = entrySignals.map((s) => ({
      x: new Date(s.time!).getTime(),
      y: s.price,
      marker: {
        size: 8,
        fillColor: s.type === "buy" ? "#22c55e" : "#ef4444",
        strokeColor: "#fff",
        strokeWidth: 2,
      },
      label: {
        borderColor: s.type === "buy" ? "#22c55e" : "#ef4444",
        offsetY: s.type === "buy" ? 22 : -16,
        style: {
          color: "#fff",
          background: s.type === "buy" ? "#16a34a" : "#dc2626",
          fontSize: "11px",
          fontWeight: 700,
        },
        text: s.type === "buy" ? "BUY" : "SELL",
      },
    }));

    const yaxis: any[] = [];
    if (latest && (latest.type === "buy" || latest.type === "sell")) {
      yaxis.push({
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
      if (latest.tpLevel != null) {
        yaxis.push({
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
      if (latest.slLevel != null) {
        yaxis.push({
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
    }

    return {
      chart: {
        type: "candlestick",
        background: "transparent",
        toolbar: { show: true },
        animations: { enabled: false },
      },
      theme: { mode: "dark" },
      title: {
        text:
          entrySignals.length > 0
            ? `ReadyPips indicator · ${entrySignals.length} signal(s)`
            : "ReadyPips indicator · scanning…",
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
          colors: { upward: "#22c55e", downward: "#ef4444" },
        },
      },
      annotations: { points, yaxis },
      tooltip: { theme: "dark" },
    } as any;
  }, [entrySignals, latest]);

  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          ReadyPips indicator overlay · green BUY · red SELL · blue ENTRY · TP/SL
        </p>
        <div className="flex items-center gap-2">
          {perm !== "unsupported" && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5"
              onClick={() => {
                if (perm !== "granted") void requestNotify();
                else setNotifyOn((v) => !v);
              }}
            >
              {notifyOn && perm === "granted" ? (
                <>
                  <Bell className="h-3.5 w-3.5 text-amber-500" />
                  Alerts on
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  Enable alerts
                </>
              )}
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5"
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
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-[#0b0f14] dark:border-gray-800">
        {error && (
          <p className="px-4 py-2 text-sm text-red-400">{error}</p>
        )}
        {loading && candles.length === 0 ? (
          <div className="flex h-[360px] items-center justify-center text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading ReadyPips indicator…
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
            No candle data
          </div>
        )}
      </div>
    </div>
  );
}
