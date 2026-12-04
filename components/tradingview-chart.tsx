'use client';

import { useEffect, useRef, useId, useState, useCallback } from 'react';
import Image from 'next/image';
import { Sparkles, Maximize2, Minimize2 } from 'lucide-react';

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
  symbol = 'OANDA:XAUUSD',
  width = '100%',
  height = 480,
  theme = 'dark',
  interval = '15',
  premium = true,
  showWatermark = true,
  className = '',
}: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const reactId = useId().replace(/:/g, '');
  const containerId = `tv_chart_${reactId}`;
  const [expanded, setExpanded] = useState(false);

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
  }, [symbol, width, height, theme, interval, containerId, expanded]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = expanded ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [expanded]);

  const toggleExpand = useCallback(() => {
    setExpanded((v) => !v);
  }, []);

  const chartHeight = expanded
    ? 'calc(100vh - 56px)'
    : typeof height === 'number'
      ? `${height}px`
      : height;

  return (
    <div
      ref={shellRef}
      className={
        expanded
          ? 'fixed inset-0 z-[100] flex flex-col bg-black'
          : `relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-black ${className}`
      }
      style={expanded ? undefined : { height: chartHeight }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/90 px-3 py-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-green-400" />
          <span className="text-[11px] font-bold text-green-300">
            ReadyPips · {symbol} · Free indicator
          </span>
        </div>
        <button
          type="button"
          onClick={toggleExpand}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          title={expanded ? 'Exit fullscreen' : 'Expand chart'}
        >
          {expanded ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              Exit full screen
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              Expand
            </>
          )}
        </button>
      </div>

      <div
        className="relative flex-1"
        style={{ height: expanded ? chartHeight : `calc(${typeof height === 'number' ? height + 'px' : height} - 40px)` }}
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
      </div>
    </div>
  );
}
