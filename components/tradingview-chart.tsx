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

export function TradingViewChart({
  symbol = 'OANDA:XAUUSD',
  width = '100%',
  height = 560,
  theme = 'dark',
  interval = '15',
  premium = true,
  showWatermark = true,
  className = '',
}: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reactId = useId().replace(/:/g, '');
  const containerId = `tv_chart_${reactId}`;
  const [expanded, setExpanded] = useState(false);
  const lastSymbolRef = useRef<string>('');

  // Mount / remount widget ONLY when symbol, theme, or interval changes — not on expand
  useEffect(() => {
    if (!containerRef.current) return;

    // Skip redundant rebuild if same config already painted
    const key = `${symbol}|${theme}|${interval}`;
    if (lastSymbolRef.current === key && containerRef.current.childNodes.length > 0) {
      return;
    }
    lastSymbolRef.current = key;

    containerRef.current.innerHTML = '';

    const widgetHost = document.createElement('div');
    widgetHost.className = 'tradingview-widget-container__widget';
    widgetHost.style.height = '100%';
    widgetHost.style.width = '100%';
    containerRef.current.appendChild(widgetHost);

    const script = document.createElement('script');
    script.src =
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;

    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol,
      interval,
      timezone: 'Africa/Nairobi',
      theme,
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
      save_image: true,
      hide_side_toolbar: false,
      allow_symbol_change: true,
      calendar: false,
      support_host: 'https://www.tradingview.com',
      // Built-in studies only (fast). Custom Pine cannot run inside public embed.
      studies: [
        'RSI@tv-basicstudies',
        'MASimple@tv-basicstudies',
        'MACD@tv-basicstudies',
      ],
      withdateranges: true,
      details: false,
      hotlist: false,
      show_popup_button: false,
    });

    containerRef.current.appendChild(script);

    return () => {
      // cleanup on symbol change / unmount
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
      lastSymbolRef.current = '';
    };
  }, [symbol, theme, interval]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = expanded ? 'hidden' : prev || '';
    return () => {
      document.body.style.overflow = prev || '';
    };
  }, [expanded]);

  const toggleExpand = useCallback(() => {
    setExpanded((v) => !v);
  }, []);

  const normalHeight =
    typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      className={
        expanded
          ? 'fixed inset-0 z-[100] flex flex-col bg-black'
          : `relative flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-black dark:border-gray-800 ${className}`
      }
      style={expanded ? undefined : { height: normalHeight }}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/90 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-green-400" />
          <span className="truncate text-[11px] font-bold text-green-300">
            ReadyPips · {symbol} · TradingView
          </span>
        </div>
        <button
          type="button"
          onClick={toggleExpand}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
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

      {/* Widget area — size changes on expand without destroying the iframe */}
      <div className="relative min-h-0 flex-1" style={{ height: expanded ? 'calc(100vh - 44px)' : '100%' }}>
        <div
          ref={containerRef}
          id={containerId}
          className="tradingview-widget-container absolute inset-0 h-full w-full"
        />

        {showWatermark && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 opacity-[0.1]">
              <Image
                src="/readypips_ico.png"
                alt="ReadyPips"
                width={100}
                height={100}
                className="object-contain"
                priority={false}
              />
              <span className="text-xl font-black uppercase tracking-[0.3em] text-white">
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
              width={16}
              height={16}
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
