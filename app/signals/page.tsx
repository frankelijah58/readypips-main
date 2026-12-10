"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Zap,
  Globe,
  MessageCircle,
  BarChart3,
  PlusCircle,
  Send,
  Clock,
  Sparkles,
  Star,
  Activity,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useAuth } from "@/components/auth-context";
import PricingPlans from "@/components/pricing-plans";
import { TradingViewChart } from "@/components/tradingview-chart";
import { ReadyPipsIndicatorChart } from "@/components/readypips-indicator-chart";
import { useToast } from "@/hooks/use-toast";

const SYMBOLS = [
  { value: "OANDA:XAUUSD", label: "XAU/USD (Gold)" },
  { value: "OANDA:XAGUSD", label: "XAG/USD (Silver)" },
  { value: "FX:EURUSD", label: "EUR/USD" },
  { value: "FX:GBPUSD", label: "GBP/USD" },
  { value: "FX:USDJPY", label: "USD/JPY" },
  { value: "FX:USDCHF", label: "USD/CHF" },
  { value: "FX:AUDUSD", label: "AUD/USD" },
  { value: "FX:USDCAD", label: "USD/CAD" },
  { value: "FX:NZDUSD", label: "NZD/USD" },
  { value: "FX:EURGBP", label: "EUR/GBP" },
  { value: "FX:EURJPY", label: "EUR/JPY" },
  { value: "FX:GBPJPY", label: "GBP/JPY" },
  { value: "BINANCE:BTCUSDT", label: "BTC/USDT" },
  { value: "BINANCE:ETHUSDT", label: "ETH/USDT" },
  { value: "BINANCE:SOLUSDT", label: "SOL/USDT" },
  { value: "NASDAQ:AAPL", label: "AAPL" },
  { value: "NASDAQ:TSLA", label: "TSLA" },
  { value: "INDEX:US30", label: "US30" },
];

export default function SignalsPage() {
  const [loading, setLoading] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] =
    useState<string>("inactive");
  const [subscriptionType, setSubscriptionType] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<
    "whop" | "binance" | "mpesa"
  >("whop");
  const [selectedSymbol, setSelectedSymbol] = useState("OANDA:XAUUSD");

  const { toast } = useToast();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!user) return;

    const fetchStatus = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const res = await fetch("/api/dashboard", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        setSubscriptionStatus(data.user?.subscriptionStatus ?? "inactive");
        setSubscriptionType(data.user?.subscriptionType ?? "free");
      } catch (err) {
        console.error(err);
      }
    };

    fetchStatus();
  }, [user]);

  const hasAccess =
    subscriptionStatus === "active" && subscriptionType !== "free";

  const handlePlanSelect = async (plan: {
    planId: string;
    name: string;
    price: string;
    duration: number;
    provider?: "whop" | "binance" | "mpesa" | "paystack";
    phone?: string;
  }) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      setLoading(true);

      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("You need to login first.");
      }

      if (plan.provider === "mpesa") {
        const amountKES =
          typeof (plan as any).kesPrice === "number"
            ? Number((plan as any).kesPrice)
            : typeof (plan as any).kes === "number"
            ? Number((plan as any).kes)
            : 0;

        const res = await fetch("/api/mpesa/stkpush", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            phone: plan.phone,
            phoneNumber: plan.phone,
            amount: amountKES,
            currency: "KES",
            provider: "mpesa",
            planId: plan.planId,
            planName: plan.name,
            duration: plan.duration,
            userId: user?._id,
            smsPromptSent: true,
          }),
          signal: controller.signal,
        });

        const rawText = await res.text();

        let data: any = null;
        try {
          data = rawText ? JSON.parse(rawText) : null;
        } catch {
          throw new Error(rawText || "Server returned an invalid response.");
        }

        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "M-Pesa payment failed");
        }

        toast({
          title: "M-Pesa Prompt Sent",
          description: `Check ${plan.phone} and enter your M-Pesa PIN to complete payment.`,
          duration: 5000,
        });

        return { success: true, data };
      }

      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId: plan.planId,
          provider: plan.provider,
          userId: user?._id,
        }),
        signal: controller.signal,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Payment failed");
      }

      if (data.checkoutUrl) {
        toast({
          title: "Redirecting to Payment Provider",
          description: `You are being redirected to ${plan.provider} to complete your purchase.`,
          duration: 5000,
        });

        window.location.href = data.checkoutUrl;
      }

      return data;
    } catch (err: any) {
      console.error(err);

      const message =
        err?.name === "AbortError"
          ? "The request timed out. Please try again."
          : err.message || "Unable to start payment. Please try again.";

      toast({
        title: "Payment Error",
        description: message,
        duration: 5000,
        variant: "destructive",
      });

      throw new Error(message);
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        Authenticating...
      </div>
    );
  }

  if (!authLoading && !user) {
    router.replace("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black">
      <Navigation />

      <main className="container mx-auto max-w-6xl px-4 py-12">
        <div className="relative mb-10">
          <div className="absolute inset-0 -z-10 rounded-full bg-blue-500/5 blur-3xl" />
          <Card className="overflow-hidden border-gray-200 bg-white/80 shadow-xl backdrop-blur-md dark:border-gray-800 dark:bg-gray-950/80">
            <CardContent className="p-0">
              <div className="flex flex-col items-center justify-between gap-6 p-6 md:flex-row">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl bg-green-100 p-3 dark:bg-green-900/30">
                    <Zap className="h-8 w-8 text-green-600" />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 dark:bg-blue-900/30">
                        Membership
                      </span>
                      <Badge className="h-5 bg-green-500 text-[10px]">
                        Indicator Free
                      </Badge>
                    </div>
                    <h2 className="text-2xl font-black tracking-tight">
                      {hasAccess
                        ? `${subscriptionType?.toUpperCase()} PRO`
                        : "Free Indicator Active"}
                    </h2>
                  </div>
                </div>

                <div className="flex w-full items-center gap-3 md:w-auto">
                  {!hasAccess ? (
                    <Button
                      className="w-full bg-blue-600 shadow-lg shadow-blue-500/20 hover:bg-blue-700 md:w-auto"
                      onClick={() => {
                        document
                          .getElementById("plans-section")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      Upgrade Plans
                    </Button>
                  ) : (
                    <div className="hidden text-right md:block">
                      <p className="text-xs font-medium text-gray-500">Status</p>
                      <p className="text-sm font-bold text-green-600">
                        Active & Ready
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <section className="mb-12">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                <BarChart3 className="h-6 w-6 text-green-600" />
                Advanced chart + ReadyPips indicator
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                TradingView tools · indicator markers below · browser alerts
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                {SYMBOLS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  window.open(
                    "https://www.tradingview.com/chart/?symbol=" +
                      encodeURIComponent(selectedSymbol),
                    "_blank"
                  )
                }
                className="relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(34,197,94,0.55)] transition hover:scale-[1.02] hover:shadow-[0_0_28px_rgba(34,197,94,0.75)] active:scale-[0.98]"
              >
                <span className="absolute inset-0 animate-pulse rounded-xl bg-green-400/20" />
                <Activity className="relative h-4 w-4" />
                <span className="relative">Open on TradingView</span>
              </button>
            </div>
          </div>

          <Card className="mb-4 overflow-hidden border-gray-200 bg-white shadow-lg dark:border-gray-800 dark:bg-gray-950">
            <CardContent className="p-0">
              <TradingViewChart
                symbol={selectedSymbol}
                height={560}
                theme="dark"
                interval="15"
                premium={true}
                showWatermark
              />
            </CardContent>
          </Card>

          {/* Custom indicator display (BUY/SELL) — TV embed cannot run Pine */}
          <ReadyPipsIndicatorChart symbol={selectedSymbol} />
        </section>

        {hasAccess ? (
          <div className="mb-12 grid grid-cols-1 gap-8 duration-700 animate-in fade-in zoom-in-95 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xl font-bold">
                  <Sparkles className="h-5 w-5 text-yellow-500" />
                  Quick-Start Roadmap
                </h3>
                <span className="text-xs font-bold text-gray-400">
                  4 STEPS TO GO LIVE
                </span>
              </div>

              <div className="relative space-y-4">
                <div className="absolute bottom-10 left-[27px] top-10 hidden w-0.5 bg-gradient-to-b from-blue-500 to-transparent sm:block" />

                {[
                  {
                    title: "Gold chart loads by default",
                    desc: "XAU/USD opens first. Switch pair anytime from the dropdown.",
                    icon: <Globe />,
                  },
                  {
                    title: "Read indicator markers",
                    desc: "BUY/SELL on the ReadyPips chart under TradingView.",
                    icon: <BarChart3 />,
                  },
                  {
                    title: "Enable browser alerts",
                    desc: "Click Enable alerts on the indicator chart for desktop notifications.",
                    icon: <PlusCircle />,
                  },
                  {
                    title: "Trade your broker",
                    desc: "Place trades on MetaTrader, TradingView, or your broker ticket.",
                    icon: (
                      <Star className="fill-yellow-500 text-yellow-500" />
                    ),
                    highlight: true,
                  },
                ].map((step, idx) => (
                  <div
                    key={idx}
                    className={`group relative flex items-start gap-6 rounded-2xl border p-5 transition-all ${
                      step.highlight
                        ? "border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-900/10"
                        : "border-gray-100 bg-white hover:border-blue-300 dark:border-gray-800 dark:bg-gray-900"
                    }`}
                  >
                    <div
                      className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl text-xl font-black shadow-inner ${
                        step.highlight
                          ? "bg-blue-600 text-white"
                          : "bg-gray-50 text-gray-400 group-hover:text-blue-500 dark:bg-gray-800"
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="mb-0.5 text-lg font-bold">{step.title}</h4>
                      <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                        {step.desc}
                      </p>
                    </div>
                    <div className="hidden opacity-10 transition-opacity group-hover:opacity-100 sm:block">
                      {step.icon}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/30 dark:bg-amber-900/10">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <p className="text-xs font-medium leading-relaxed text-amber-800 dark:text-amber-400">
                  <strong>Admin:</strong> edit Pine at{" "}
                  <a className="underline" href="/admin/pine-ide">
                    /admin/pine-ide
                  </a>
                  . Public TV embed cannot run custom Pine; markers use the
                  ReadyPips indicator chart.
                </p>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-4">
              <Card className="group overflow-hidden border-none bg-gradient-to-br from-[#0088cc] to-[#00a2ed] text-white shadow-2xl shadow-blue-500/20">
                <CardContent className="relative p-8">
                  <div className="relative z-10">
                    <MessageCircle className="mb-4 h-12 w-12 rounded-xl bg-white/20 p-2" />
                    <h3 className="mb-2 text-2xl font-black leading-tight">
                      Join the Pro
                      <br />
                      Circle
                    </h3>
                    <p className="mb-6 text-sm text-blue-50 opacity-90">
                      Instant mobile alerts for every high-probability trade
                      setup.
                    </p>
                    <Button
                      className="w-full bg-white font-black tracking-tight text-[#0088cc] hover:bg-blue-50"
                      onClick={() =>
                        window.open("https://t.me/tradecafeafrica", "_blank")
                      }
                    >
                      Join Our Telegram
                    </Button>
                  </div>
                  <div className="absolute -bottom-4 -right-4 opacity-10 transition-transform duration-700 group-hover:scale-110">
                    <Send className="h-40 w-40" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : null}

        <section
          id="plans-section"
          className="duration-1000 animate-in fade-in slide-in-from-bottom-6"
        >
          <div className="mb-12 space-y-4 text-center">
            <h1 className="text-4xl font-black italic tracking-tighter md:text-5xl">
              {hasAccess ? "UPGRADE YOUR PLAN" : "LEVEL UP YOUR TRADES"}
            </h1>
            <p className="mx-auto max-w-xl text-lg text-gray-500">
              {hasAccess
                ? "Need more time or a longer commitment? Choose a plan that fits your trading style."
                : "Gain the unfair advantage with institutional-grade signals and private community access."}
            </p>

            <div className="flex flex-col items-center gap-6 pt-4">
              <div className="flex w-fit rounded-2xl border border-gray-200 bg-gray-100 p-1.5 dark:border-gray-800 dark:bg-gray-900">
                {["whop", "binance", "mpesa"].map((p) => (
                  <button
                    key={p}
                    onClick={() =>
                      setSelectedProvider(p as "whop" | "binance" | "mpesa")
                    }
                    className={`rounded-xl px-8 py-2.5 text-sm font-bold transition-all ${
                      selectedProvider === p
                        ? "scale-105 bg-white shadow-md dark:bg-gray-800"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {p === "whop"
                      ? "Card / Apple Pay"
                      : p === "binance"
                      ? "Crypto (USDT)"
                      : "M-Pesa"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <PricingPlans
            showGetStarted={!user}
            onPlanSelect={handlePlanSelect}
            loading={loading}
            currentPlan={subscriptionStatus}
          />
        </section>
      </main>

      <Footer />
    </div>
  );
}
