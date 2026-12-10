"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  LogOut,
  Menu,
  X,
  AreaChart,
  Copy,
  MoreVertical,
  HelpCircle,
  MessageSquare,
  Shield,
  FileText,
  TrendingUp,
  Trophy,
  BookOpen,
  Landmark,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-context";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { CreditDisplay } from "@/components/credit-display";

type UserRole = "partner" | "affiliate" | "admin";

export function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out successfully");
    router.push("/login");
  };

  const handlePropFundClick = () => {
    toast.info("Prop Fund is under development", {
      description: "This feature is coming soon. Stay tuned!",
    });
  };

  const navigationItems = [
    {
      name: "Indicator",
      href: "/signals",
      icon: TrendingUp,
      description: "Trading signals & alerts",
    },
    {
      name: "Copy Trading",
      href: "/copy-trading",
      icon: Copy,
      description: "Copy expert traders",
    },
    {
      name: "Funding",
      href: "/funding",
      icon: Trophy,
      description: "Funded challenges & competitions",
    },
  ];

  const gatedItems = [
    {
      name: "Partner / Affiliate",
      icon: AreaChart,
      description: "Partner & affiliate dashboard",
    },
  ];

  const resolvePartnerAffiliatePath = () => {
    if (!user) return "/login";

    switch (user.role) {
      case "partner":
        return user.partnerProfile?.isApproved === true
          ? "/partner/dashboard"
          : "/partner/pending";
      case "affiliate":
        return user.affiliateProfile?.isActive === true
          ? "/affiliate/dashboard"
          : "/affiliate/pending";
      case "admin":
        return "/admin/partners";
      default:
        return "/partner/onboarding";
    }
  };

  const moreItems = [
    { name: "Academy", href: "/academy", icon: BookOpen },
    { name: "Telegram Bot", href: "/telegram-bot", icon: MessageSquare },
    { name: "Support", href: "/support", icon: HelpCircle },
    { name: "FAQs", href: "/faqs", icon: MessageSquare },
    { name: "Testimonials", href: "/testimonials", icon: MessageSquare },
    { name: "Privacy Policy", href: "/privacy-policy", icon: Shield },
    { name: "Terms & Conditions", href: "/terms-conditions", icon: FileText },
  ];

  const isActive = (href: string) => pathname === href;

  const handlePartnerAffiliateNavigation = () => {
    if (!user) {
      toast.info("Please login to continue");
      router.push(`/login?redirect=${resolvePartnerAffiliatePath()}`);
      return;
    }
    router.push(resolvePartnerAffiliatePath());
  };

  const partnerLabel = user
    ? user.role === "affiliate"
      ? "Profile Settings"
      : "Profile Settings"
    : "Partner / Affiliate";

  return (
    <>
      <nav className="hidden lg:flex items-center justify-between w-full max-w-7xl mx-auto px-4 py-4 bg-white dark:bg-black border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center space-x-4">
          <Link href="/" className="flex items-center">
            <div className="relative h-8">
              <img
                src="/readypips_ico.png"
                alt="Ready Pips Logo"
                className="h-8 w-auto dark:hidden"
              />
              <img
                src="/logo-dark.png"
                alt="Ready Pips Logo"
                className="h-8 w-auto hidden dark:block"
              />
            </div>
          </Link>
        </div>

        <div className="flex items-center space-x-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive(item.href) ? "default" : "ghost"}
                  size="sm"
                  className={`flex items-center space-x-2 ${
                    isActive(item.href)
                      ? "bg-green-600 hover:bg-green-700 text-white"
                      : "text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Button>
              </Link>
            );
          })}

          <Button
            variant="ghost"
            size="sm"
            onClick={handlePropFundClick}
            className="flex items-center space-x-2 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Landmark className="w-4 h-4" />
            <span>Prop Fund</span>
            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
              Soon
            </span>
          </Button>

          {gatedItems.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.name}
                variant="ghost"
                size="sm"
                onClick={() => handlePartnerAffiliateNavigation()}
                className="flex items-center space-x-2 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Icon className="w-4 h-4" />
                <span>{item.name}</span>
              </Button>
            );
          })}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="flex items-center space-x-2 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <span>More</span>
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Resources</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {moreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.name} href={item.href}>
                    <DropdownMenuItem className="cursor-pointer flex items-center space-x-2">
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </DropdownMenuItem>
                  </Link>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center space-x-2">
          <ThemeSwitcher />
          {user && <CreditDisplay />}

          {user ? (
            <>
              <Link href="/profile">
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex items-center space-x-2 text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center font-medium">
                    {user.firstName && user.lastName
                      ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
                      : user.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col items-start leading-tight text-left">
                    <span className="hidden sm:inline">
                      {user.firstName || user.email}
                    </span>
                    <span className="hidden sm:inline text-sm text-slate-500">
                      {partnerLabel}
                    </span>
                  </div>
                </Button>
              </Link>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>
      </nav>

      <nav className="lg:hidden bg-white dark:bg-black border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center">
            <div className="relative h-8">
              <img
                src="/logo-dark.png"
                alt="Ready Pips Logo"
                className="h-8 w-auto"
              />
            </div>
          </Link>

          <div className="flex items-center space-x-2">
            <ThemeSwitcher />
            {user && <CreditDisplay />}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-black dark:text-white"
            >
              {isMobileMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="px-4 pb-4 space-y-2 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-800">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.name} href={item.href}>
                  <Button
                    variant={isActive(item.href) ? "default" : "ghost"}
                    className={`w-full justify-start ${
                      isActive(item.href)
                        ? "bg-green-600 hover:bg-green-700 text-white"
                        : "text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    <div className="text-left">
                      <div>{item.name}</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        {item.description}
                      </div>
                    </div>
                  </Button>
                </Link>
              );
            })}

            <Button
              variant="ghost"
              className="w-full justify-start text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
              onClick={() => {
                setIsMobileMenuOpen(false);
                handlePropFundClick();
              }}
            >
              <Landmark className="w-4 h-4 mr-2" />
              <div className="text-left">
                <div className="flex items-center gap-2">
                  Prop Fund
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    Soon
                  </span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Prop firm funding
                </div>
              </div>
            </Button>

            {gatedItems.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.name}
                  variant="ghost"
                  className="w-full justify-start text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handlePartnerAffiliateNavigation();
                  }}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  <div className="text-left">
                    <div>{item.name}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {item.description}
                    </div>
                  </div>
                </Button>
              );
            })}

            <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
              <div className="text-xs font-semibold text-gray-600 dark:text-gray-400 px-2 py-1">
                More
              </div>
              {moreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.name} href={item.href}>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {item.name}
                    </Button>
                  </Link>
                );
              })}
            </div>

            <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
              {user ? (
                <>
                  <Link href="/profile">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <div className="w-6 h-6 rounded-full bg-green-600 text-white flex items-center justify-center font-medium text-xs mr-2">
                        {user.firstName && user.lastName
                          ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
                          : user.email.charAt(0).toUpperCase()}
                      </div>
                      Profile
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={handleLogout}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Button className="w-full justify-start bg-green-600 hover:bg-green-700 text-white">
                      Sign Up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
