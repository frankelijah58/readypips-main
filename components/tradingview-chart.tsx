'use client';

import { useEffect, useRef, useId } from 'react';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';

interface TradingViewChartProps {
  symbol?: string;
  width?: string | number;
  height?: string | number;
  theme?: 'light' | 'dark';
  interval?: string;
  /** @deprecated Indicator is free for everyone */
  premium?: boolean;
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
  premium = true,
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

    const studies = [
      'RSI@tv-basicstudies',
      'MASimple@tv-basicstudies',
      'MACD@tv-basicstudies',
    ];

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
      hide_legend: false,
      save_image: false,
      hide_side_toolbar: false,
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
  }, [symbol, width, height, theme, interval, containerId]);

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

      {/* Free for everyone */}
      <div className="absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-green-500/40 bg-green-500/15 px-3 py-1 backdrop-blur-md">
        <Sparkles className="h-3.5 w-3.5 text-green-400" />
        <span className="text-[11px] font-bold text-green-300">
          ReadyPips Indicator Active · Free
        </span>
      </div>
    </div>
  );
}
