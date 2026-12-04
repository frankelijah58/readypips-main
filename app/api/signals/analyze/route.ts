import { NextRequest, NextResponse } from "next/server";
import { ReadyPipsStrategy, type Candle } from "@/lib/readypips-strategy";

export const dynamic = "force-dynamic";

function mapToBinance(symbol: string): string | null {
  const s = symbol.toUpperCase();
  if (s.includes("BTCUSDT") || s.endsWith(":BTCUSDT")) return "BTCUSDT";
  if (s.includes("ETHUSDT")) return "ETHUSDT";
  if (s.includes("SOLUSDT")) return "SOLUSDT";
  if (s.includes("BNBUSDT")) return "BNBUSDT";
  if (s.includes("XRPUSDT")) return "XRPUSDT";
  return null;
}

function mapToYahoo(symbol: string): string | null {
  const s = symbol.toUpperCase();
  if (s.includes("XAUUSD") || s.includes("GOLD")) return "GC=F";
  if (s.includes("XAGUSD") || s.includes("SILVER")) return "SI=F";
  if (s.includes("EURUSD")) return "EURUSD=X";
  if (s.includes("GBPUSD")) return "GBPUSD=X";
  if (s.includes("USDJPY")) return "USDJPY=X";
  if (s.includes("AUDUSD")) return "AUDUSD=X";
  if (s.includes("USDCAD")) return "USDCAD=X";
  if (s.includes("USDCHF")) return "USDCHF=X";
  if (s.includes("NZDUSD")) return "NZDUSD=X";
  if (s.includes("EURGBP")) return "EURGBP=X";
  if (s.includes("EURJPY")) return "EURJPY=X";
  if (s.includes("GBPJPY")) return "GBPJPY=X";
  if (s.includes("AAPL")) return "AAPL";
  if (s.includes("TSLA")) return "TSLA";
  if (s.includes("US30") || s.includes("DJI")) return "^DJI";
  return null;
}

async function fetchBinanceCandles(pair: string): Promise<Candle[]> {
  const url = `https://api.binance.com/api/v3/klines?symbol=${pair}&interval=15m&limit=200`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Binance error ${res.status}`);
  const rows = (await res.json()) as any[];
  return rows.map((r) => ({
    time: Number(r[0]),
    open: parseFloat(r[1]),
    high: parseFloat(r[2]),
    low: parseFloat(r[3]),
    close: parseFloat(r[4]),
  }));
}

async function fetchYahooCandles(ticker: string): Promise<Candle[]> {
  // yahoo-finance2 typings vary by major version; use loose typing to avoid
  // "Property 'quotes' does not exist on type 'never'".
  const mod: any = await import("yahoo-finance2");
  const YahooFinanceCtor = mod.default ?? mod.YahooFinance ?? mod;

  const end = new Date();
  const start = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  const chartOpts = {
    period1: start,
    period2: end,
    interval: "15m" as const,
  };

  let result: any;
  if (typeof YahooFinanceCtor === "function") {
    // v3+ class API: new YahooFinance().chart(...)
    try {
      const yf = new YahooFinanceCtor();
      if (typeof yf.chart === "function") {
        result = await yf.chart(ticker, chartOpts);
      } else {
        // older default-export function style
        result = await YahooFinanceCtor.chart(ticker, chartOpts);
      }
    } catch {
      result = await YahooFinanceCtor.chart(ticker, chartOpts);
    }
  } else if (YahooFinanceCtor && typeof YahooFinanceCtor.chart === "function") {
    result = await YahooFinanceCtor.chart(ticker, chartOpts);
  } else {
    throw new Error("yahoo-finance2 chart API not available");
  }

  const quotes: any[] = Array.isArray(result?.quotes) ? result.quotes : [];

  return quotes
    .filter((q) => q && q.open != null && q.close != null)
    .map((q) => ({
      time: new Date(q.date).getTime(),
      open: Number(q.open),
      high: Number(q.high),
      low: Number(q.low),
      close: Number(q.close),
    }));
}

export async function GET(req: NextRequest) {
  const t0 = Date.now();
  try {
    const symbol = req.nextUrl.searchParams.get("symbol") || "BINANCE:BTCUSDT";
    const includeChart = req.nextUrl.searchParams.get("chart") !== "0";
    const binance = mapToBinance(symbol);
    const yahoo = mapToYahoo(symbol);

    let candles: Candle[] = [];
    let source = "none";

    if (binance) {
      candles = await fetchBinanceCandles(binance);
      source = `binance:${binance}`;
    } else if (yahoo) {
      candles = await fetchYahooCandles(yahoo);
      source = `yahoo:${yahoo}`;
    } else {
      candles = await fetchBinanceCandles("BTCUSDT");
      source = "binance:BTCUSDT(fallback)";
    }

    const tFetch = Date.now();
    const strategy = new ReadyPipsStrategy();
    const result = strategy.analyze(candles);
    const tDone = Date.now();

    const latest =
      [...result.signals].reverse().find((s) => s.type === "buy" || s.type === "sell") ||
      null;

    const chartCandles = includeChart
      ? candles.slice(-100).map((c) => ({
          time: c.time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      : undefined;

    return NextResponse.json({
      success: true,
      status: "ok",
      free: true,
      symbol,
      source,
      candleCount: candles.length,
      zigzagCount: result.zigzagCount,
      lastPrice: result.lastPrice,
      latestSignal: latest,
      signals: result.signals,
      patterns: result.patterns,
      stats: result.stats,
      candles: chartCandles,
      timing: {
        fetchMs: tFetch - t0,
        analyzeMs: tDone - tFetch,
        totalMs: tDone - t0,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("signals/analyze error", error);
    return NextResponse.json(
      {
        success: false,
        status: "error",
        message: error?.message || "Analysis failed",
        timing: { totalMs: Date.now() - t0 },
      },
      { status: 500 }
    );
  }
}
