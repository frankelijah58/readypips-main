"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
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
  Copy,
  Check,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { useAuth } from "@/components/auth-context";
import PricingPlans from "@/components/pricing-plans";
import { TradingViewChart } from "@/components/tradingview-chart";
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
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] =
    useState<string>("inactive");
  const [subscriptionType, setSubscriptionType] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<
    "whop" | "binance" | "mpesa"
  >("whop");
  const [selectedSymbol, setSelectedSymbol] = useState("OANDA:XAUUSD");
  const [copiedPine, setCopiedPine] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!user) return;

    const fetchStatus = async () => {
      setSubscriptionLoading(true);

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
      } finally {
        setSubscriptionLoading(false);
      }
    };

    fetchStatus();
  }, [user]);

  const hasAccess =
    subscriptionStatus === "active" && subscriptionType !== "free";

  const copyReadyPipsPine = async () => {
    try {
      const res = await fetch("/api/indicators/readypips");
      const data = await res.json();
      if (!data?.success || !data?.source) {
        throw new Error(data?.message || "Failed to load strategy");
      }
      await navigator.clipboard.writeText(data.source);
      setCopiedPine(true);
      toast({
        title: "READYPIPS.COM copied",
        description:
          "Paste into TradingView Pine Editor. Works on any market pair you open.",
        duration: 4000,
      });
      setTimeout(() => setCopiedPine(false), 2500);
    } catch (err: any) {
      toast({
        title: "Copy failed",
        description: err?.message || "Could not copy indicator source",
        variant: "destructive",
        duration: 4000,
      });
    }
  };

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

        return {
          success: true,
          message:
            data?.message ||
            data?.CustomerMessage ||
            "Prompt sent successfully.",
          MerchantRequestID:
            data?.MerchantRequestID ||
            data?.merchantRequestID ||
            data?.merchantRequestId ||
            data?.data?.MerchantRequestID ||
            data?.data?.merchantRequestID ||
            data?.data?.merchantRequestId,
          CheckoutRequestID:
            data?.CheckoutRequestID ||
            data?.checkoutRequestID ||
            data?.checkoutRequestId ||
            data?.data?.CheckoutRequestID ||
            data?.data?.checkoutRequestID ||
            data?.data?.checkoutRequestId,
          ResponseCode:
            data?.ResponseCode ||
            data?.responseCode ||
            data?.data?.ResponseCode ||
            data?.data?.responseCode,
          CustomerMessage:
            data?.CustomerMessage ||
            data?.customerMessage ||
            data?.data?.CustomerMessage ||
            data?.data?.customerMessage,
          data,
        };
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

      <main className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="relative mb-10">
          <div className="absolute inset-0 bg-blue-500/5 blur-3xl -z-10 rounded-full" />
          <Card className="bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden">
            <CardContent className="p-0">
              <div className="flex flex-col md:flex-row items-center justify-between p-6 gap-6">
                <div className="flex items-center gap-4">
                  <div
                    className={`p-3 rounded-2xl ${
                      hasAccess
                        ? "bg-green-100 dark:bg-green-900/30"
                        : "bg-gray-100 dark:bg-gray-800"
                    }`}
                  >
                    {hasAccess ? (
                      <Zap className="h-8 w-8 text-green-600" />
                    ) : (
                      <Lock className="h-8 w-8 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                        Membership
                      </span>
                      {hasAccess && (
                        <Badge className="bg-green-500 text-[10px] h-5">
                          Verified
                        </Badge>
                      )}
                    </div>
                    <h2 className="text-2xl font-black tracking-tight">
                      {hasAccess
                        ? `${subscriptionType?.toUpperCase()} PRO`
                        : "Trial Version (Indicator Locked)"}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  {!hasAccess ? (
                    <Button
                      className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20"
                      onClick={() => {
                        document
                          .getElementById("plans-section")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      Upgrade Now
                    </Button>
                  ) : (
                    <div className="text-right hidden md:block">
                      <p className="text-xs text-gray-500 font-medium">Status</p>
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="h-6 w-6 text-green-600" />
                {hasAccess
                  ? "Advanced Chart + ReadyPips Indicator"
                  : "Advanced Chart"}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {hasAccess
                  ? "READYPIPS.COM works on any pair — Gold, Forex, Crypto, Indices"
                  : "Full advanced tools open · Only the ReadyPips invite-only indicator is locked"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              >
                {SYMBOLS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>

              {hasAccess ? (
                <>
                  <button
                    type="button"
                    onClick={copyReadyPipsPine}
                    className="inline-flex items-center gap-2 rounded-xl border border-green-500/40 bg-green-500/10 px-4 py-2.5 text-sm font-bold text-green-600 transition hover:bg-green-500/20 dark:text-green-400"
                  >
                    {copiedPine ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copiedPine ? "Copied" : "Copy Pine"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        "https://www.tradingview.com/chart/?symbol=" +
                          encodeURIComponent(selectedSymbol),
                        "_blank"
                      )
                    }
                    className="relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(34,197,94,0.55)] transition hover:shadow-[0_0_28px_rgba(34,197,94,0.75)] hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <span className="absolute inset-0 rounded-xl animate-pulse bg-green-400/20" />
                    <Activity className="relative h-4 w-4" />
                    <span className="relative">Open on any pair</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById("plans-section")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(245,158,11,0.45)] transition hover:shadow-[0_0_28px_rgba(245,158,11,0.65)] hover:scale-[1.02]"
                >
                  <Lock className="h-4 w-4" />
                  Unlock Indicator
                </button>
              )}
            </div>
          </div>

          <Card className="bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-800 overflow-hidden shadow-lg">
            <CardContent className="p-0">
              <TradingViewChart
                symbol={selectedSymbol}
                height={560}
                theme="dark"
                interval="15"
                premium={hasAccess}
                showWatermark
              />
            </CardContent>
          </Card>

          {!hasAccess && (
            <div className="mt-4 rounded-2xl border border-amber-200/60 bg-amber-50/80 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-full bg-amber-100 p-2 dark:bg-amber-900/40">
                    <Lock className="h-4 w-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                      Invite-only ReadyPips indicator is locked
                    </p>
                    <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                      You already have advanced chart tools (RSI, MA, MACD,
                      toolbars). Upgrade to unlock the ReadyPips invite-only
                      indicator on TradingView.
                    </p>
                  </div>
                </div>
                <Button
                  className="bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0"
                  onClick={() => {
                    document
                      .getElementById("plans-section")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  View Plans
                </Button>
              </div>
            </div>
          )}
        </section>

        {hasAccess ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in zoom-in-95 duration-700 mb-12">
            <div className="lg:col-span-8 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-yellow-500" />
                  Quick-Start Roadmap
                </h3>
                <span className="text-xs font-bold text-gray-400">
                  4 STEPS TO GO LIVE
                </span>
              </div>

              <div className="relative space-y-4">
                <div className="absolute left-[27px] top-10 bottom-10 w-0.5 bg-gradient-to-b from-blue-500 to-transparent hidden sm:block" />

                {[
                  {
                    title: "TradingView Login",
                    desc: "Open your TradingView desktop or web app.",
                    icon: <Globe />,
                  },
                  {
                    title: "Open Charts",
                    desc: "Open any market pair — strategy auto-adapts via symbol ticker.",
                    icon: <BarChart3 />,
                  },
                  {
                    title: "Indicators Menu",
                    desc: "Click the 'Indicators' button at the top top bar.",
                    icon: <PlusCircle />,
                  },
                  {
                    title: "Invite-Only Scripts",
                    desc: "Search for 'Ready pips' and click to activate.",
                    icon: (
                      <Star className="fill-yellow-500 text-yellow-500" />
                    ),
                    highlight: true,
                  },
                ].map((step, idx) => (
                  <div
                    key={idx}
                    className={`relative group flex items-start gap-6 p-5 rounded-2xl transition-all border ${
                      step.highlight
                        ? "bg-blue-50/50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800"
                        : "bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 hover:border-blue-300"
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shadow-inner ${
                        step.highlight
                          ? "bg-blue-600 text-white"
                          : "bg-gray-50 dark:bg-gray-800 text-gray-400 group-hover:text-blue-500"
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-lg mb-0.5">{step.title}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                    <div className="hidden sm:block opacity-10 group-hover:opacity-100 transition-opacity">
                      {step.icon}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 flex gap-4 items-center">
                <div className="h-10 w-10 bg-amber-100 dark:bg-amber-900/40 rounded-full flex items-center justify-center flex-shrink-0">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <p className="text-xs text-amber-800 dark:text-amber-400 font-medium leading-relaxed">
                  <strong>Syncing in progress:</strong> Indicators usually appear
                  instantly, but TradingView can occasionally take up to{" "}
                  <strong>12 hours</strong> to update your invite-only list. Try
                  refreshing your browser.
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <Card className="bg-gradient-to-br from-[#0088cc] to-[#00a2ed] text-white border-none shadow-2xl shadow-blue-500/20 overflow-hidden group">
                <CardContent className="p-8 relative">
                  <div className="relative z-10">
                    <MessageCircle className="h-12 w-12 mb-4 bg-white/20 p-2 rounded-xl" />
                    <h3 className="text-2xl font-black mb-2 leading-tight">
                      Join the Pro
                      <br />
                      Circle
                    </h3>
                    <p className="text-blue-50 text-sm mb-6 opacity-90">
                      Instant mobile alerts for every high-probability trade
                      setup.
                    </p>
                    <Button
                      className="w-full bg-white text-[#0088cc] hover:bg-blue-50 font-black tracking-tight"
                      onClick={() =>
                        window.open("https://t.me/tradecafeafrica", "_blank")
                      }
                    >
                      Join Our Telegram
                    </Button>
                  </div>
                  <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-700">
                    <Send className="h-40 w-40" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800">
                <CardContent className="space-y-4 pt-6">
                  <div className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-gray-800">
                    <span className="text-xs text-gray-500">Auto-Renew</span>
                    <span className="text-xs font-bold">Enabled</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-gray-800">
                    <span className="text-xs text-gray-500">Website</span>
                    <span className="text-xs font-bold text-blue-500 underline">
                      readypips.com
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    className="w-full text-xs font-bold text-gray-400 hover:text-red-500"
                  >
                    Manage Subscription
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : null}

        <section
          id="plans-section"
          className="animate-in fade-in slide-in-from-bottom-6 duration-1000"
        >
          <div className="text-center space-y-4 mb-12">
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter italic">
              {hasAccess ? "UPGRADE YOUR PLAN" : "LEVEL UP YOUR TRADES"}
            </h1>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">
              {hasAccess
                ? "Need more time or a longer commitment? Choose a plan that fits your trading style."
                : "Gain the unfair advantage with institutional-grade signals and private community access."}
            </p>

            <div className="flex flex-col items-center gap-6 pt-4">
              <div className="flex p-1.5 bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-fit">
                {["whop", "binance", "mpesa"].map((p) => (
                  <button
                    key={p}
                    onClick={() =>
                      setSelectedProvider(p as "whop" | "binance" | "mpesa")
                    }
                    className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      selectedProvider === p
                        ? "bg-white dark:bg-gray-800 shadow-md scale-105"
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
