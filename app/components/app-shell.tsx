"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  CalendarDays,
  ChartNoAxesColumn,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Wallet,
  Settings,
  HeartHandshake,
  Users,
  Menu,
  X,
  GraduationCap,
  ClipboardCheck,
  FileText,
  Bell,
  ChevronRight,
} from "lucide-react";

import { Brand } from "@/components/brand";
import { useAuth } from "@/components/providers";
import { api, getMyTutorVerification } from "@/lib/api";
import { toast } from "sonner";

const learnerNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/requests", label: "Requests", icon: Users },
  { href: "/lessons", label: "Lessons", icon: CalendarDays },
  { href: "/agreements", label: "Agreements", icon: FileText },
  { href: "/progress", label: "Daily learning log", icon: ChartNoAxesColumn },
  { href: "/payments", label: "Payments", icon: Wallet },
];

const tutorNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/notifications", label: "Notifications", icon: Bell },
  {
    href: "/tutor/manage",
    label: "My teaching profile",
    icon: GraduationCap,
  },
  {
    href: "/tutor/onboarding",
    label: "Verification",
    icon: ShieldCheck,
  },
  { href: "/requests", label: "Requests", icon: Users },
  { href: "/lessons", label: "Lessons", icon: CalendarDays },
  { href: "/agreements", label: "Agreements", icon: FileText },
  { href: "/progress", label: "Daily learning log", icon: ChartNoAxesColumn },
  { href: "/earnings", label: "Earnings & payouts", icon: Wallet },
];

const adminNav = [
  { href: "/admin", label: "Tutor management", icon: Users },
  { href: "/admin/verification", label: "Tutor verifications", icon: ShieldCheck },
  { href: "/admin/payments", label: "Payments & payouts", icon: Wallet },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/requests", label: "Tutoring requests", icon: Users },
  { href: "/admin/progress", label: "Progress oversight", icon: ChartNoAxesColumn },
  { href: "/agreements", label: "Agreements", icon: FileText },
  {
    href: "/safeguarding",
    label: "Safety & reports",
    icon: HeartHandshake,
  },
];

function isActivePath(path: string, href: string) {
  // Admin destinations are sibling pages. Treating /admin as a parent
  // incorrectly highlighted Tutor management on every admin sub-page.
  if (href === "/admin" || href === "/dashboard") return path === href;
  return path === href || path.startsWith(`${href}/`);
}

function getRoleLabel(role: string) {
  return role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getInitials(firstName?: string, lastName?: string) {
  return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
}

export function AppShell({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description?: string;
}) {
  const { user, loading, signOut } = useAuth();

  const router = useRouter();
  const path = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const [verificationStatus, setVerificationStatus] = useState<string | null>(
    null,
  );

  const [verificationChecked, setVerificationChecked] = useState(false);

  const isTutor = user?.role === "TUTOR";
  const isTutorOnboarding = path.startsWith("/tutor/onboarding");
  const isApprovedTutor = isTutor && verificationStatus === "APPROVED";

  // Authentication protection.
  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(path)}`);
    }
  }, [loading, user, router, path]);

  // Keep the unread badge current without requesting the full notification feed.
  useEffect(() => {
    if (loading || !user) {
      setUnreadNotifications(0);
      return;
    }

    let cancelled = false;
    const loadUnreadCount = async () => {
      try {
        const result = await api<{ unread_count: number }>("/notifications?limit=1");
        if (!cancelled) setUnreadNotifications(Math.max(0, result.unread_count || 0));
      } catch {
        // Navigation remains available if the notification service is unavailable.
      }
    };

    void loadUnreadCount();
    const interval = window.setInterval(loadUnreadCount, 45000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user?.id, loading]);

  // Close mobile navigation whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  // Check tutor verification status.
  useEffect(() => {
    let cancelled = false;

    if (loading || !user) {
      setVerificationChecked(false);
      setVerificationStatus(null);
      return;
    }

    if (user.role !== "TUTOR") {
      setVerificationStatus(null);
      setVerificationChecked(true);
      return;
    }

    setVerificationChecked(false);
    setVerificationStatus(null);

    async function checkTutorVerification() {
      try {
        const verification = await getMyTutorVerification();

        if (!cancelled) {
          setVerificationStatus(verification.status);
        }
      } catch (error) {
        console.error("Unable to retrieve tutor verification status:", error);

        if (!cancelled) {
          setVerificationStatus(null);
        }
      } finally {
        if (!cancelled) {
          setVerificationChecked(true);
        }
      }
    }

    checkTutorVerification();

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.role, loading]);

  // Redirect tutors who have not been approved.
  useEffect(() => {
    if (
      !loading &&
      user?.role === "TUTOR" &&
      verificationChecked &&
      verificationStatus !== "APPROVED" &&
      !isTutorOnboarding
    ) {
      router.replace("/tutor/onboarding");
    }
  }, [
    loading,
    user?.role,
    verificationChecked,
    verificationStatus,
    isTutorOnboarding,
    router,
  ]);

  async function resendEmailConfirmation() {
    if (resendingEmail) return;
    setResendingEmail(true);
    try {
      const result = await api<{ message: string }>("/auth/resend-verification", { method: "POST" });
      toast.success(result.message || "Confirmation email sent.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not resend the confirmation email.");
    } finally {
      setResendingEmail(false);
    }
  }

  const emailConfirmationBanner = user && !user.is_email_verified ? (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-amber-950">Confirm your email address</p>
        <p className="mt-1 text-sm text-amber-800">We sent a confirmation link to {user.email}. Check your inbox or request another email.</p>
      </div>
      <button type="button" onClick={resendEmailConfirmation} disabled={resendingEmail} className="shrink-0 rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60">
        {resendingEmail ? "Sending…" : "Resend confirmation"}
      </button>
    </div>
  ) : null;

  // Authentication loading state.
  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F7F9FC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#1769D2]/20 border-t-[#1769D2]" />

          <p className="text-xs font-medium text-[#8290A4]">
            Preparing your workspace...
          </p>
        </div>
      </div>
    );
  }

  // Wait until tutor verification has been checked.
  if (isTutor && !verificationChecked) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F7F9FC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#1769D2]/20 border-t-[#1769D2]" />

          <p className="text-xs font-medium text-[#8290A4]">
            Checking your tutor verification...
          </p>
        </div>
      </div>
    );
  }

  // Unverified tutors get the onboarding page only.
  // No dashboard sidebar or application navigation is displayed.
  if (isTutor && !isApprovedTutor) {
    if (!isTutorOnboarding) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#F7F9FC]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#1769D2]/20 border-t-[#1769D2]" />

            <p className="text-xs font-medium text-[#8290A4]">
              Redirecting to tutor onboarding...
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F7F9FC]">
        {/* Dedicated onboarding content layout */}
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-10 sm:px-7 sm:pt-12 lg:px-10 lg:pt-14">
          <div className="mx-auto w-full max-w-6xl">
            <div className="mb-8">
              <h1 className="page-heading">{title}</h1>

              {description && (
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#758298]">
                  {description}
                </p>
              )}
            </div>

            {emailConfirmationBanner}
            {children}
          </div>
        </main>
      </div>
    );
  }

  // Normal application workspace.
  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  const items = isAdmin
    ? adminNav
    : user.role === "TUTOR"
      ? tutorNav
      : learnerNav;

  const initials = getInitials(user.first_name, user.last_name);
  const fullName = `${user.first_name} ${user.last_name}`.trim();
  const roleLabel = getRoleLabel(user.role);

  const showSafetyLink = !isAdmin;

  // Sign out.
  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await signOut();

      setMobileOpen(false);

      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not log out");

      setSigningOut(false);
    }
  };

  // Navigation styling.
  const navLinkClass = (href: string) => {
    const active = isActivePath(path, href);

    return [
      "group relative flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5",
      "text-[13px] font-medium transition-colors duration-150",
      active
        ? "bg-[#EAF2FF] font-semibold text-[#145FC0] shadow-[inset_0_0_0_1px_rgba(23,105,210,0.10)]"
        : "text-[#64748B] hover:bg-[#F4F7FB] hover:text-[#102A56]",
    ].join(" ");
  };

  // Main navigation.
  const renderNavigation = () => (
    <nav className="space-y-1" aria-label="Main navigation">
      {items.map((item) => {
        const active = isActivePath(path, item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            aria-current={active ? "page" : undefined}
            className={navLinkClass(item.href)}
          >
            {active && (
              <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#1769D2]" />
            )}

            <Icon
              size={18}
              strokeWidth={active ? 2.2 : 1.8}
              className="shrink-0"
            />

            <span className="flex-1">{item.label}</span>

            {item.href === "/notifications" && unreadNotifications > 0 && (
              <span className="min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-[10px] font-bold leading-4 text-white">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            )}

            {active && <ChevronRight size={15} className="text-[#1769D2]/60" />}
          </Link>
        );
      })}
    </nav>
  );

  // Account navigation.
  const renderAccountNavigation = () => (
    <nav className="space-y-1" aria-label="Account navigation">
      <Link
        href="/settings"
        onClick={() => setMobileOpen(false)}
        aria-current={path === "/settings" ? "page" : undefined}
        className={navLinkClass("/settings")}
      >
        <Settings size={18} strokeWidth={1.8} />
        <span>Settings</span>
      </Link>

      {showSafetyLink && (
        <Link
          href="/safeguarding"
          onClick={() => setMobileOpen(false)}
          aria-current={
            isActivePath(path, "/safeguarding") ? "page" : undefined
          }
          className={navLinkClass("/safeguarding")}
        >
          <HeartHandshake size={18} strokeWidth={1.8} />
          <span>Help & safety</span>
        </Link>
      )}
    </nav>
  );

  // User identity.
  const renderUserIdentity = () => (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E9F2FF] text-sm font-bold text-[#1769D2] ring-4 ring-[#F7F9FC]">
        {initials || "U"}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-[#102A56]">
          {fullName || "Tutova user"}
        </p>

        <p className="mt-0.5 truncate text-[11px] font-medium text-[#8A96A8]">
          {roleLabel}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] flex-col border-r border-[#E7EBF2] bg-white lg:flex">
        <div className="flex h-[76px] shrink-0 items-center border-b border-[#EDF0F5] px-6">
          <Brand />
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-6">
          {isAdmin && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#98A3B4]">Administration</p>}
          {renderNavigation()}

          <div className="my-7 border-t border-[#EDF0F5]" />

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#98A3B4]">
            Account
          </p>

          {renderAccountNavigation()}
        </div>

        <div className="shrink-0 border-t border-[#EDF0F5] p-4">
          <div className="rounded-2xl bg-[#F7F9FC] p-3">
            {renderUserIdentity()}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E8EDF3] bg-white px-3 py-2.5 text-xs font-semibold text-[#758298] transition-colors hover:border-red-100 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={15} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="min-h-screen lg:pl-[250px]">
        {/* Mobile-only header */}
        <header className="sticky top-0 z-20 border-b border-[#E7EBF2] bg-white/95 backdrop-blur-xl lg:hidden">
          <div className="flex h-[68px] items-center px-4 sm:px-7">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((open) => !open)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#52647C] transition-colors hover:bg-[#F6F8FB]"
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              <Brand />
            </div>
          </div>

          {mobileOpen && (
            <div className="border-t border-[#EDF0F5] bg-white px-4 pb-5 pt-4 shadow-lg">
              <div className="mb-5 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-3">
                {renderUserIdentity()}
              </div>

              {renderNavigation()}

              <div className="my-5 border-t border-[#EDF0F5]" />

              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#98A3B4]">
                Account
              </p>

              {renderAccountNavigation()}

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={18} />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          )}
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1560px] px-4 py-7 sm:px-7 sm:py-9 xl:px-10 2xl:px-12">
          <div className="mb-7 sm:mb-8">
            <h1 className="page-heading">{title}</h1>

            {description && (
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#758298]">
                {description}
              </p>
            )}
          </div>

          {emailConfirmationBanner}
          {children}
        </main>
      </div>
    </div>
  );
}
