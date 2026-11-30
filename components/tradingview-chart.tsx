'use client';

import { useEffect, useRef, useId } from 'react';
import Image from 'next/image';
import { Lock, Sparkles } from 'lucide-react';

interface TradingViewChartProps {
  symbol?: string;
  width?: string | number;
  height?: string | number;
  theme?: 'light' | 'dark';
  interval?: string;
  /** Premium users get studies + indicator overlay */
  premium?: boolean;
  /** Show ReadyPips watermark */
  showWatermark?: boolean;
  className?: string;
}

declare global {
  interface Window {
    TradingView: any;
  }
}

export function TradingViewChart({
  symbol = 'FX:EURUSD',
  width = '100%',
  height = 480,
  theme = 'dark',
  interval = '15',
  premium = false,
  showWatermark = true,
  className = '',
}: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reactId = useId().replace(/:/g, '');
  const containerId = `tv_chart_${reactId}`;

  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.innerHTML = '';

    const script = document.createElement('script');
    script.src =
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;

    // Free: plain chart, no studies
    // Premium: RSI + MA + MACD (invite-only ReadyPips script is activated on TradingView app)
    const studies = premium
      ? [
          'RSI@tv-basicstudies',
          'MASimple@tv-basicstudies',
          'MACD@tv-basicstudies',
        ]
      : [];

    script.innerHTML = JSON.stringify({
      autosize: true,
      width: width,
      height: height,
      symbol: symbol,
      interval: interval,
      timezone: 'Africa/Nairobi',
      theme: theme,
      style: '1',
      locale: 'en',
      enable_publishing: false,
      backgroundColor:
        theme === 'dark' ? 'rgba(15, 15, 15, 1)' : 'rgba(255, 255, 255, 1)',
      gridColor:
        theme === 'dark'
          ? 'rgba(42, 46, 57, 0.5)'
          : 'rgba(230, 236, 243, 0.5)',
      hide_top_toolbar: false,
      hide_legend: !premium,
      save_image: false,
      hide_side_toolbar: !premium,
      allow_symbol_change: true,
      calendar: false,
      support_host: 'https://www.tradingview.com',
      container_id: containerId,
      studies,
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [symbol, width, height, theme, interval, premium, containerId]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-black ${className}`}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      <div
        ref={containerRef}
        id={containerId}
        className="tradingview-widget-container h-full w-full"
      />

      {/* ReadyPips watermark */}
      {showWatermark && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 opacity-[0.12]">
            <Image
              src="/readypips_ico.png"
              alt="ReadyPips"
              width={120}
              height={120}
              className="object-contain"
            />
            <span className="text-2xl font-black tracking-[0.3em] text-white uppercase">
              Ready Pips
            </span>
          </div>
        </div>
      )}

      {/* Corner brand mark */}
      {showWatermark && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-20 flex items-center gap-2 rounded-lg bg-black/50 px-2.5 py-1.5 backdrop-blur-sm">
          <Image
            src="/readypips_ico.png"
            alt="ReadyPips"
            width={18}
            height={18}
            className="object-contain"
          />
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/80">
            Ready Pips
          </span>
        </div>
      )}

      {/* Premium indicator badge */}
      {premium && (
        <div className="absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-green-500/40 bg-green-500/15 px-3 py-1 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-green-400" />
          <span className="text-[11px] font-bold text-green-300">
            ReadyPips Indicator Active
          </span>
        </div>
      )}

      {/* Free user lock overlay strip */}
      {!premium && (
        <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between gap-2 border-b border-amber-500/30 bg-gradient-to-r from-amber-500/20 via-black/70 to-amber-500/20 px-4 py-2 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-[11px] font-semibold text-amber-200">
              Free chart — ReadyPips invite-only indicator locked
            </span>
          </div>
          <span className="hidden text-[10px] font-bold uppercase tracking-wide text-amber-300/80 sm:inline">
            Upgrade for full signals
          </span>
        </div>
      )}
    </div>
  );
}
