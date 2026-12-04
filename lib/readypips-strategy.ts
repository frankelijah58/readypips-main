/**
 * READYPIPS.COM harmonic pattern strategy (TypeScript).
 * Port of the Pine Script — works on any OHLC series / market pair.
 */

export type Candle = {
  open: number;
  high: number;
  low: number;
  close: number;
  time: number;
};

export type Signal = {
  type: "buy" | "sell" | "buy_close" | "sell_close";
  price: number;
  tpLevel?: number;
  slLevel?: number;
  patterns?: { name: string; type: string }[];
  message: string;
  time?: number;
  outcome?: "tp" | "sl" | "open";
};

export type StrategyStats = {
  totalEntries: number;
  closedTrades: number;
  wins: number;
  losses: number;
  winRate: number | null;
  openTrades: number;
};

type Ratios = { xab: number; xad: number; abc: number; bcd: number };

export class ReadyPipsStrategy {
  private config = {
    ewRate: 0.382,
    tpRate: 0.618,
    slRate: -0.618,
  };

  private state = {
    inBuyTrade: false,
    inSellTrade: false,
    buyTpLevel: null as number | null,
    buySlLevel: null as number | null,
    sellTpLevel: null as number | null,
    sellSlLevel: null as number | null,
  };

  private abs(v: number) {
    return Math.abs(v);
  }

  private calculateZigzag(candles: Candle[]) {
    const points: { index: number; value: number; type: string }[] = [];
    let direction = 0;

    for (let i = 1; i < candles.length; i++) {
      const current = candles[i];
      const previous = candles[i - 1];
      const isUp = current.close >= current.open;
      const isDown = current.close <= current.open;
      const wasUp = previous.close >= previous.open;
      const wasDown = previous.close <= previous.open;

      if (wasUp && isDown && direction !== -1) {
        direction = -1;
        points.push({ index: i - 1, value: previous.high, type: "high" });
      } else if (wasDown && isUp && direction !== 1) {
        direction = 1;
        points.push({ index: i - 1, value: previous.low, type: "low" });
      }
    }
    return points;
  }

  private getLastZigzagValues(
    zigzagPoints: { value: number }[],
    n: number
  ) {
    const values: (number | null)[] = [];
    const len = zigzagPoints.length;
    for (let i = 0; i < n && i < len; i++) {
      values.push(zigzagPoints[len - 1 - i]?.value ?? null);
    }
    return values.reverse();
  }

  private calculateRatios(
    x: number,
    a: number,
    b: number,
    c: number,
    d: number
  ): Ratios {
    return {
      xab: this.abs(b - a) / this.abs(x - a),
      xad: this.abs(a - d) / this.abs(x - a),
      abc: this.abs(b - c) / this.abs(a - b),
      bcd: this.abs(c - d) / this.abs(b - c),
    };
  }

  private isABCD(r: Ratios) {
    return r.abc >= 0.382 && r.abc <= 0.886 && r.bcd >= 1.13 && r.bcd <= 2.618;
  }
  private isBat(r: Ratios) {
    return (
      r.xab >= 0.382 &&
      r.xab <= 0.5 &&
      r.abc >= 0.382 &&
      r.abc <= 0.886 &&
      r.bcd >= 1.618 &&
      r.bcd <= 2.618 &&
      r.xad <= 1.0
    );
  }
  private isGartley(r: Ratios) {
    return (
      r.xab >= 0.5 &&
      r.xab <= 0.618 &&
      r.abc >= 0.382 &&
      r.abc <= 0.886 &&
      r.bcd >= 1.13 &&
      r.bcd <= 2.618 &&
      r.xad >= 0.75 &&
      r.xad <= 0.875
    );
  }
  private isButterfly(r: Ratios) {
    return (
      r.xab <= 0.786 &&
      r.abc >= 0.382 &&
      r.abc <= 0.886 &&
      r.bcd >= 1.618 &&
      r.bcd <= 2.618 &&
      r.xad >= 1.27 &&
      r.xad <= 1.618
    );
  }
  private isCrab(r: Ratios) {
    return (
      r.xab >= 0.5 &&
      r.xab <= 0.875 &&
      r.abc >= 0.382 &&
      r.abc <= 0.886 &&
      r.bcd >= 2.0 &&
      r.bcd <= 5.0 &&
      r.xad >= 1.382 &&
      r.xad <= 5.0
    );
  }
  private isShark(r: Ratios) {
    return (
      r.xab >= 0.5 &&
      r.xab <= 0.875 &&
      r.abc >= 1.13 &&
      r.abc <= 1.618 &&
      r.bcd >= 1.27 &&
      r.bcd <= 2.24 &&
      r.xad >= 0.886 &&
      r.xad <= 1.13
    );
  }

  private recognizePatterns(
    x: number,
    a: number,
    b: number,
    c: number,
    d: number
  ) {
    const r = this.calculateRatios(x, a, b, c, d);
    const patterns: { name: string; type: string }[] = [];
    const checks: [string, (r: Ratios) => boolean][] = [
      ["ABCD", this.isABCD.bind(this)],
      ["Bat", this.isBat.bind(this)],
      ["Gartley", this.isGartley.bind(this)],
      ["Butterfly", this.isButterfly.bind(this)],
      ["Crab", this.isCrab.bind(this)],
      ["Shark", this.isShark.bind(this)],
    ];

    for (const [name, fn] of checks) {
      if (!fn(r)) continue;
      if (d < c) patterns.push({ name, type: "bullish" });
      if (d > c) patterns.push({ name, type: "bearish" });
    }
    return patterns;
  }

  private fibLevel(d: number, c: number, rate: number) {
    const range = this.abs(d - c);
    return d > c ? d - range * rate : d + range * rate;
  }

  analyze(candles: Candle[]): {
    signals: Signal[];
    patterns: { name: string; type: string }[];
    lastPrice: number | null;
    zigzagCount: number;
    stats: StrategyStats;
  } {
    this.state = {
      inBuyTrade: false,
      inSellTrade: false,
      buyTpLevel: null,
      buySlLevel: null,
      sellTpLevel: null,
      sellSlLevel: null,
    };

    const emptyStats: StrategyStats = {
      totalEntries: 0,
      closedTrades: 0,
      wins: 0,
      losses: 0,
      winRate: null,
      openTrades: 0,
    };

    if (!candles?.length) {
      return {
        signals: [],
        patterns: [],
        lastPrice: null,
        zigzagCount: 0,
        stats: emptyStats,
      };
    }

    const zigzagPoints = this.calculateZigzag(candles);
    if (zigzagPoints.length < 5) {
      return {
        signals: [],
        patterns: [],
        lastPrice: candles[candles.length - 1].close,
        zigzagCount: zigzagPoints.length,
        stats: emptyStats,
      };
    }

    const lastValues = this.getLastZigzagValues(zigzagPoints, 5);
    const [x, a, b, c, d] = lastValues;
    if ([x, a, b, c, d].some((v) => v == null || !Number.isFinite(v as number))) {
      return {
        signals: [],
        patterns: [],
        lastPrice: candles[candles.length - 1].close,
        zigzagCount: zigzagPoints.length,
        stats: emptyStats,
      };
    }

    const patterns = this.recognizePatterns(
      x as number,
      a as number,
      b as number,
      c as number,
      d as number
    );

    const signals: Signal[] = [];
    let wins = 0;
    let losses = 0;
    let totalEntries = 0;

    const start = Math.max(5, candles.length - 120);
    for (let i = start; i < candles.length; i++) {
      const slice = candles.slice(0, i + 1);
      const zz = this.calculateZigzag(slice);
      if (zz.length < 5) continue;
      const vals = this.getLastZigzagValues(zz, 5);
      const [xx, aa, bb, cc, dd] = vals;
      if ([xx, aa, bb, cc, dd].some((v) => v == null)) continue;

      const pats = this.recognizePatterns(
        xx as number,
        aa as number,
        bb as number,
        cc as number,
        dd as number
      );
      const candle = candles[i];
      const entry = this.fibLevel(dd as number, cc as number, this.config.ewRate);
      const tp = this.fibLevel(dd as number, cc as number, this.config.tpRate);
      const sl = this.fibLevel(dd as number, cc as number, this.config.slRate);

      const bullish = pats.filter((p) => p.type === "bullish");
      const bearish = pats.filter((p) => p.type === "bearish");

      if (bullish.length && candle.close <= entry && !this.state.inBuyTrade) {
        totalEntries++;
        signals.push({
          type: "buy",
          price: candle.close,
          tpLevel: tp,
          slLevel: sl,
          patterns: bullish,
          message: `BUY — ${bullish.map((p) => p.name).join(", ")}`,
          time: candle.time,
          outcome: "open",
        });
        this.state.inBuyTrade = true;
        this.state.buyTpLevel = tp;
        this.state.buySlLevel = sl;
      }

      if (this.state.inBuyTrade) {
        const hitTp = candle.high >= (this.state.buyTpLevel as number);
        const hitSl = candle.low <= (this.state.buySlLevel as number);
        if (hitTp || hitSl) {
          const outcome: "tp" | "sl" = hitTp && !hitSl ? "tp" : hitSl && !hitTp ? "sl" : hitTp ? "tp" : "sl";
          if (outcome === "tp") wins++;
          else losses++;
          signals.push({
            type: "buy_close",
            price: candle.close,
            message: outcome === "tp" ? "BUY exit TP" : "BUY exit SL",
            time: candle.time,
            outcome,
          });
          this.state.inBuyTrade = false;
        }
      }

      if (bearish.length && candle.close >= entry && !this.state.inSellTrade) {
        totalEntries++;
        signals.push({
          type: "sell",
          price: candle.close,
          tpLevel: tp,
          slLevel: sl,
          patterns: bearish,
          message: `SELL — ${bearish.map((p) => p.name).join(", ")}`,
          time: candle.time,
          outcome: "open",
        });
        this.state.inSellTrade = true;
        this.state.sellTpLevel = tp;
        this.state.sellSlLevel = sl;
      }

      if (this.state.inSellTrade) {
        const hitTp = candle.low <= (this.state.sellTpLevel as number);
        const hitSl = candle.high >= (this.state.sellSlLevel as number);
        if (hitTp || hitSl) {
          const outcome: "tp" | "sl" = hitTp && !hitSl ? "tp" : hitSl && !hitTp ? "sl" : hitTp ? "tp" : "sl";
          if (outcome === "tp") wins++;
          else losses++;
          signals.push({
            type: "sell_close",
            price: candle.close,
            message: outcome === "tp" ? "SELL exit TP" : "SELL exit SL",
            time: candle.time,
            outcome,
          });
          this.state.inSellTrade = false;
        }
      }
    }

    const closedTrades = wins + losses;
    const openTrades =
      (this.state.inBuyTrade ? 1 : 0) + (this.state.inSellTrade ? 1 : 0);

    return {
      signals,
      patterns,
      lastPrice: candles[candles.length - 1].close,
      zigzagCount: zigzagPoints.length,
      stats: {
        totalEntries,
        closedTrades,
        wins,
        losses,
        winRate: closedTrades > 0 ? Math.round((wins / closedTrades) * 1000) / 10 : null,
        openTrades,
      },
    };
  }
}
