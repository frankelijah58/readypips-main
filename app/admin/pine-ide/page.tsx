"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Code2,
  Save,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function AdminPineIdePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState("");
  const [name, setName] = useState("Janestradescom / ReadyPips v6");
  const [version, setVersion] = useState("6");
  const [enabled, setEnabled] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [adminOk, setAdminOk] = useState(false);

  const authHeaders = useCallback(() => {
    const token = localStorage.getItem("token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const verifyAdmin = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return false;
    }
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: authHeaders(),
      });
      if (!res.ok) {
        router.replace("/login");
        return false;
      }
      const data = await res.json();
      const role = String(data.user?.role || "");
      const ok =
        data.user?.isAdmin === true ||
        role === "admin" ||
        role === "super_admin" ||
        role === "moderator";
      if (!ok) {
        toast({
          title: "Access denied",
          description: "Pine IDE is admin only",
          variant: "destructive",
        });
        router.replace("/signals");
        return false;
      }
      setAdminOk(true);
      return true;
    } catch {
      router.replace("/login");
      return false;
    }
  }, [authHeaders, router, toast]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pine", {
        headers: authHeaders(),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load Pine source");
      }
      setSource(data.source || "");
      setName(data.name || "ReadyPips");
      setVersion(data.version || "6");
      setEnabled(data.enabled !== false);
      setUpdatedAt(data.updatedAt || null);
    } catch (e: any) {
      toast({
        title: "Load failed",
        description: e?.message || "Could not load script",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [authHeaders, toast]);

  useEffect(() => {
    (async () => {
      const ok = await verifyAdmin();
      if (ok) await load();
    })();
  }, [verifyAdmin, load]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pine", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ source, name, version, enabled }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Save failed");
      }
      setUpdatedAt(data.updatedAt || new Date().toISOString());
      toast({
        title: "Saved",
        description: "Pine script updated. Indicator consumers will pick it up.",
      });
    } catch (e: any) {
      toast({
        title: "Save failed",
        description: e?.message || "Could not save",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!adminOk && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0f14] text-white/60">
        Checking admin access…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f14] text-gray-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0f14]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Admin
            </Link>
            <div className="h-5 w-px bg-white/15" />
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-amber-400" />
              <div>
                <h1 className="text-sm font-bold tracking-wide">
                  ReadyPips Pine IDE
                </h1>
                <p className="text-[10px] uppercase tracking-wider text-white/40">
                  Admin only · strategy editor
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded border-white/20"
              />
              Indicator enabled
            </label>
            <Button
              size="sm"
              variant="outline"
              className="border-white/15 bg-transparent text-white hover:bg-white/10"
              onClick={load}
              disabled={loading}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Reload
            </Button>
            <Button
              size="sm"
              className="bg-amber-500 text-black hover:bg-amber-400"
              onClick={save}
              disabled={saving || loading}
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {saving ? "Saving…" : "Save"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
              onClick={() => window.open("/signals", "_blank")}
            >
              <Play className="mr-1.5 h-3.5 w-3.5" />
              Open signals chart
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-4 lg:grid-cols-[1fr_280px]">
        <section className="overflow-hidden rounded-xl border border-white/10 bg-[#111827]">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-md border border-white/10 bg-black/40 px-2 py-1 text-xs font-semibold text-white outline-none focus:border-amber-500/50"
              />
              <span className="text-[10px] text-white/40">v</span>
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-14 rounded-md border border-white/10 bg-black/40 px-2 py-1 text-xs text-white outline-none focus:border-amber-500/50"
              />
            </div>
            {updatedAt && (
              <span className="text-[10px] text-white/40">
                Updated {new Date(updatedAt).toLocaleString()}
              </span>
            )}
          </div>

          {loading ? (
            <div className="flex h-[70vh] items-center justify-center text-sm text-white/40">
              Loading Pine source…
            </div>
          ) : (
            <textarea
              value={source}
              onChange={(e) => setSource(e.target.value)}
              spellCheck={false}
              className="h-[70vh] w-full resize-y bg-[#0d1117] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3] outline-none"
              placeholder="//@version=5&#10;strategy(...)"
            />
          )}
        </section>

        <aside className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-400">
              How display works
            </h2>
            <ul className="space-y-2 text-xs leading-relaxed text-white/60">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                Save here to update the ReadyPips strategy source.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                Site chart draws BUY/SELL from the server-side engine (same logic).
              </li>
              <li className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                Public TradingView embed cannot run custom Pine — markers use our chart overlay.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                Paste this source into TradingView.com Pine Editor for native arrows + alerts.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-white/50">
              Webhook
            </h2>
            <code className="block break-all rounded-lg bg-black/40 p-2 text-[10px] text-emerald-300">
              https://www.readypips.com/api/tradingview-webhook
            </code>
            <p className="mt-2 text-[11px] text-white/40">
              Use with TV alerts so fires land in MongoDB and power browser notifications.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111827] p-4 text-[11px] text-white/40">
            Lines: {source ? source.split("\n").length : 0} · Chars:{" "}
            {source.length.toLocaleString()}
          </div>
        </aside>
      </main>
    </div>
  );
}
