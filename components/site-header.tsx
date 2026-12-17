"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ArrowRight,
  Menu,
  X,
  UserRound,
  LogOut,
  Bell,
} from "lucide-react";

import { TutorSearch } from "./tutor-search";
import { useAuth } from "@/components/providers";
import { api, getMyTutorVerification } from "@/lib/api";

const learnerLinks = [
  {
    label: "For parents",
    href: "/#parents",
    description: "Find the right learning support for your child.",
  },
  {
    label: "For individual learners",
    href: "/#individual-learners",
    description: "Build skills and learn at your own pace.",
  },
  {
    label: "Explore subjects",
    href: "/#subjects",
    description: "Browse subjects and areas of learning.",
  },
  {
    label: "Explore tutors",
    href: "/discover",
    description: "Discover tutors and compare their profiles.",
  },
  {
    label: "Learning resources",
    href: "/#resources",
    description: "Helpful materials for better learning.",
  },
  {
    label: "How it works",
    href: "/#how-it-works",
    description: "Understand how Tutova connects learners and tutors.",
  },
  {
    label: "Frequently asked questions",
    href: "/#faqs",
    description: "Find answers to common questions about learning on Tutova.",
  },
];

const tutorLinks = [
  { label: "Tutor registration", href: "/register/tutor" },
  { label: "Tutor pricing & payout", href: "/become-a-tutor#pricing" },
  {
    label: "Tutor listing guidelines",
    href: "/become-a-tutor#listing-guidelines",
  },
  { label: "Tutor guidelines", href: "/become-a-tutor#guidelines" },
  { label: "Tutor verification", href: "/become-a-tutor#verification" },
  { label: "Tutor FAQs", href: "/become-a-tutor#faqs" },
];

type MenuName = "learners" | "tutors" | null;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const [activeMenu, setActiveMenu] = useState<MenuName>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const [verificationStatus, setVerificationStatus] = useState<string | null>(
    null,
  );

  const headerRef = useRef<HTMLElement>(null);

  const { user, loading, signOut } = useAuth();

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
        // Keep the header usable if notifications are temporarily unavailable.
      }
    };

    void loadUnreadCount();
    const interval = window.setInterval(loadUnreadCount, 45000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user?.id, loading]);

  const isTutor = user?.role === "TUTOR";

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const isApprovedTutor = isTutor && verificationStatus === "APPROVED";

  const accountHref = isAdmin
    ? "/admin"
    : isTutor && !isApprovedTutor
      ? "/tutor/onboarding"
      : "/dashboard";

  const accountLabel = isAdmin
    ? "Go to Admin Dashboard"
    : isTutor && !isApprovedTutor
      ? "Go to Profile"
      : "Go to Dashboard";

  // Active route detection for dropdown sections.
  function isLinkActive(href: string) {
    const path = href.split("#")[0];

    if (!path) return false;

    if (path === "/") {
      return pathname === "/";
    }

    return pathname === path || pathname.startsWith(`${path}/`);
  }

  const isLearnerMenuActive = learnerLinks.some((item) =>
    isLinkActive(item.href),
  );

  const isTutorMenuActive = tutorLinks.some((item) => isLinkActive(item.href));

  // Retrieve the tutor's actual verification status.
  useEffect(() => {
    let cancelled = false;

    if (loading || !user || user.role !== "TUTOR") {
      setVerificationStatus(null);
      return;
    }

    setVerificationStatus(null);

    async function fetchVerificationStatus() {
      try {
        const verification = await getMyTutorVerification();

        if (!cancelled) {
          setVerificationStatus(verification.status);
        }
      } catch (error) {
        if (!cancelled) {
          setVerificationStatus(null);

          console.error("Unable to retrieve tutor verification status:", error);
        }
      }
    }

    fetchVerificationStatus();

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.role, loading]);

  const initials = user
    ? `${user.first_name?.charAt(0) ?? ""}${user.last_name?.charAt(0) ?? ""}`.toUpperCase()
    : "";

  const fullName = user ? `${user.first_name} ${user.last_name}`.trim() : "";

  const formattedRole = user?.role
    ? user.role
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "";

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setActiveMenu(null);
        setAccountOpen(false);
        setMobileAccountOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveMenu(null);
        setMobileOpen(false);
        setAccountOpen(false);
        setMobileAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function closeNavigation() {
    setActiveMenu(null);
    setMobileOpen(false);
    setAccountOpen(false);
    setMobileAccountOpen(false);
  }

  function toggleMenu(menu: Exclude<MenuName, null>) {
    setActiveMenu((current) => (current === menu ? null : menu));
    setAccountOpen(false);
  }

  async function handleSignOut() {
    try {
      await signOut();
      closeNavigation();
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Unable to sign out:", error);
    }
  }

  const desktopTriggerClass = (menu: Exclude<MenuName, null>) => {
    const isActive =
      activeMenu === menu ||
      (menu === "learners" && isLearnerMenuActive) ||
      (menu === "tutors" && isTutorMenuActive);

    return `group flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
      isActive
        ? "bg-[#F0F7FF] text-[#0077E6]"
        : "text-slate-700 hover:bg-[#F4F8FB] hover:text-[#0077E6]"
    }`;
  };

  const mobileTriggerClass = (menu: Exclude<MenuName, null>) => {
    const isActive =
      activeMenu === menu ||
      (menu === "learners" && isLearnerMenuActive) ||
      (menu === "tutors" && isTutorMenuActive);

    return `flex min-h-12 w-full items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-[#F0F7FF] text-[#0077E6]"
        : "text-[#102A56] hover:bg-[#F7F9FC] hover:text-[#0077E6]"
    }`;
  };

  const desktopDirectLinkClass = (active: boolean) =>
    `rounded-lg px-3 py-2.5 text-[13px] font-semibold leading-none transition-all duration-200 ${
      active
        ? "bg-[#F0F7FF] text-[#0077E6]"
        : "text-slate-700 hover:bg-[#F4F8FB] hover:text-[#0077E6]"
    }`;

  const mobileDirectLinkClass = (active: boolean) =>
    `flex min-h-12 items-center rounded-xl px-3 text-sm font-semibold transition-all duration-200 ${
      active
        ? "bg-[#F0F7FF] text-[#0077E6]"
        : "text-[#102A56] hover:bg-[#F7F9FC] hover:text-[#0077E6]"
    }`;

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-[100] w-full border-b border-[#E8EDF3] bg-white/95 shadow-sm backdrop-blur-xl"
    >
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
        {/* Brand */}
        <div className="flex min-w-0 items-center">
          <Link
            href="/"
            onClick={closeNavigation}
            className="group flex shrink-0 items-center gap-2.5 transition-opacity duration-200 hover:opacity-80"
            aria-label="Tutova home"
          >
            <Image
              src="/images/logo.png"
              alt="Tutova logo"
              width={180}
              height={60}
              priority
              className="h-11 w-auto object-contain sm:h-12"
            />

            <span className="text-[25px] font-bold tracking-tight text-[#102A56]">
              Tutova<span className="text-[#00AFA0]">.</span>
            </span>
          </Link>
        </div>
        {/* Desktop navigation */}
        <nav
          className="hidden items-center gap-2 lg:flex"
          aria-label="Main navigation"
        >
          {/* Learner dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("learners")}
              aria-expanded={activeMenu === "learners"}
              aria-haspopup="true"
              className={desktopTriggerClass("learners")}
            >
              For Learners
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${
                  activeMenu === "learners" ? "rotate-180" : ""
                }`}
              />
            </button>

            {activeMenu === "learners" && (
              <div className="absolute left-0 top-full z-50 mt-3 w-[370px] overflow-hidden rounded-2xl border border-[#E8EDF3] bg-white p-2 shadow-[0_20px_60px_rgba(16,42,86,0.14)]">
                <div className="px-4 pb-3 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#00AFA0]">
                    Learn with Tutova
                  </p>

                  <p className="mt-1 text-[13px] leading-5 text-slate-500">
                    Everything learners need, in one place.
                  </p>
                </div>

                <div className="space-y-0.5">
                  {learnerLinks.map((item) => {
                    const active = isLinkActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeNavigation}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-start justify-between rounded-xl px-4 py-3 transition-all duration-200 ${
                          active ? "bg-[#F0F7FF]" : "hover:bg-[#F4F8FB]"
                        }`}
                      >
                        <span>
                          <span
                            className={`block text-[13px] font-semibold transition-colors ${
                              active
                                ? "text-[#0077E6]"
                                : "text-[#243B5A] group-hover:text-[#0077E6]"
                            }`}
                          >
                            {item.label}
                          </span>

                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {item.description}
                          </span>
                        </span>

                        <ArrowRight
                          size={14}
                          className={`mt-1 shrink-0 transition-all ${
                            active
                              ? "translate-x-0.5 text-[#0077E6]"
                              : "text-slate-300 opacity-0 group-hover:translate-x-0.5 group-hover:text-[#0077E6] group-hover:opacity-100"
                          }`}
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Tutor dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("tutors")}
              aria-expanded={activeMenu === "tutors"}
              aria-haspopup="true"
              className={desktopTriggerClass("tutors")}
            >
              Become a Tutor
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${
                  activeMenu === "tutors" ? "rotate-180" : ""
                }`}
              />
            </button>

            {activeMenu === "tutors" && (
              <div className="absolute left-0 top-full z-50 mt-3 w-[310px] overflow-hidden rounded-2xl border border-[#E8EDF3] bg-white p-2 shadow-[0_20px_60px_rgba(16,42,86,0.14)]">
                <div className="px-4 pb-3 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#00AFA0]">
                    Tutor information
                  </p>

                  <p className="mt-1 text-[13px] leading-5 text-slate-500">
                    Resources for teaching on Tutova.
                  </p>
                </div>

                <div className="space-y-0.5">
                  {tutorLinks.map((item) => {
                    const active = isLinkActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeNavigation}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center justify-between rounded-xl px-4 py-3 text-[13px] font-semibold transition-all duration-200 ${
                          active
                            ? "bg-[#F0F7FF] text-[#0077E6]"
                            : "text-[#243B5A] hover:bg-[#F4F8FB] hover:text-[#0077E6]"
                        }`}
                      >
                        {item.label}

                        <ArrowRight
                          size={14}
                          className={`transition-all ${
                            active
                              ? "translate-x-0.5 text-[#0077E6]"
                              : "text-slate-300 opacity-0 group-hover:translate-x-0.5 group-hover:text-[#0077E6] group-hover:opacity-100"
                          }`}
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* About */}
          <Link
            href="/about"
            onClick={closeNavigation}
            aria-current={pathname === "/about" ? "page" : undefined}
            className={desktopDirectLinkClass(pathname === "/about")}
          >
            About us
          </Link>
        </nav>

        {/* Desktop actions */}
        <div className="hidden shrink-0 items-center gap-5 lg:flex">
          {!loading && user ? (
            <>
            <Link
              href="/notifications"
              onClick={closeNavigation}
              aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8EDF3] text-[#52647C] transition-colors hover:border-[#B8D5F5] hover:bg-[#F0F7FF] hover:text-[#0077E6]"
            >
              <Bell size={19} />
              {unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-[10px] font-bold leading-4 text-white ring-2 ring-white">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((open) => !open);
                  setActiveMenu(null);
                }}
                aria-label="Open account menu"
                aria-expanded={accountOpen}
                aria-haspopup="true"
                className="flex items-center gap-2 rounded-full border border-[#E8EDF3] p-1 pr-3 transition-all duration-200 hover:border-[#B8D5F5] hover:bg-[#F7FAFD]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#102A56] text-sm font-bold text-white">
                  {initials}
                </span>

                <span className="max-w-[110px] truncate text-[13px] font-semibold text-[#102A56]">
                  {user.first_name}
                </span>

                <ChevronDown
                  size={15}
                  className={`text-slate-500 transition-transform ${
                    accountOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full z-50 mt-3 w-[270px] overflow-hidden rounded-2xl border border-[#E8EDF3] bg-white p-2 shadow-[0_20px_60px_rgba(16,42,86,0.14)]">
                  <div className="border-b border-[#EDF0F4] px-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#102A56] text-sm font-bold text-white">
                        {initials}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#102A56]">
                          {fullName}
                        </p>

                        <p className="truncate text-xs text-slate-500">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 inline-flex rounded-full bg-[#F0F7FF] px-3 py-1 text-[11px] font-semibold text-[#0077E6]">
                      {formattedRole}
                    </p>
                  </div>

                  <Link
                    href={accountHref}
                    onClick={closeNavigation}
                    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold text-[#102A56] transition-all duration-200 hover:bg-[#F0F7FF] hover:text-[#0077E6]"
                  >
                    <UserRound size={16} />
                    {accountLabel}
                  </Link>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold text-red-600 transition-all duration-200 hover:bg-red-50"
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </div>
              )}
            </div>
            </>
          ) : !loading ? (
            <>
              <Link
                href="/login"
                className="text-[13px] font-semibold text-[#102A56] transition-colors duration-200 hover:text-[#0077E6]"
              >
                Log in
              </Link>

              <Link
                href="/discover"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0077E6] px-6 text-[13px] font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0066C7] hover:shadow-md"
              >
                Find a tutor
                <ArrowRight size={15} />
              </Link>
            </>
          ) : (
            <div className="h-10 w-28 animate-pulse rounded-full bg-slate-100" />
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen((open) => !open);
            setActiveMenu(null);
            setAccountOpen(false);
          }}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5EAF0] text-[#102A56] transition-all duration-200 hover:border-[#B8D5F5] hover:bg-[#F0F7FF] hover:text-[#0077E6] lg:hidden"
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {/* Mobile navigation */}
      {mobileOpen && (
        <div className="max-h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain border-t border-[#E8EDF3] bg-white px-5 pb-6 pt-5 shadow-[0_16px_30px_rgba(16,42,86,0.07)] lg:hidden">
          <div className="mx-auto max-w-7xl">
            {/* Mobile search */}
            <div className="mb-5 sm:hidden">
              <TutorSearch mobile onSearch={closeNavigation} />
            </div>

            {/* Mobile account */}
            {!loading && user && (
              <div className="mb-5 flex items-center justify-between">
                <Link
                  href="/notifications"
                  onClick={closeNavigation}
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E8EDF3] text-[#52647C]"
                  aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
                >
                  <Bell size={20} />
                  {unreadNotifications > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>}
                </Link>
              <div className="flex-1 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-3">
                <button
                  type="button"
                  onClick={() => setMobileAccountOpen((open) => !open)}
                  aria-expanded={mobileAccountOpen}
                  className="flex w-full items-center justify-between"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#102A56] text-sm font-bold text-white">
                      {initials}
                    </span>

                    <span className="min-w-0 text-left">
                      <span className="block truncate text-sm font-bold text-[#102A56]">
                        {fullName}
                      </span>

                      <span className="block truncate text-xs text-slate-500">
                        {user.email}
                      </span>
                    </span>
                  </span>

                  <ChevronDown
                    size={17}
                    className={`shrink-0 text-slate-500 transition-transform ${
                      mobileAccountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {mobileAccountOpen && (
                  <div className="mt-3 border-t border-[#E5EAF0] pt-3">
                    <span className="inline-flex rounded-full bg-[#F0F7FF] px-3 py-1 text-[11px] font-semibold text-[#0077E6]">
                      {formattedRole}
                    </span>

                    <Link
                      href={accountHref}
                      onClick={closeNavigation}
                      className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#102A56] transition-all duration-200 hover:bg-[#F0F7FF] hover:text-[#0077E6]"
                    >
                      <UserRound size={16} />
                      {accountLabel}
                    </Link>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition-all duration-200 hover:bg-red-50"
                    >
                      <LogOut size={16} />
                      Log out
                    </button>
                  </div>
                )}
              </div>
              </div>
            )}

            {/* Learner section */}
            <div className="border-b border-[#EDF0F4] pb-3">
              <button
                type="button"
                onClick={() => toggleMenu("learners")}
                aria-expanded={activeMenu === "learners"}
                className={mobileTriggerClass("learners")}
              >
                <span>For Learners</span>

                <ChevronDown
                  size={17}
                  className={`transition-transform duration-200 ${
                    activeMenu === "learners" ? "rotate-180" : ""
                  }`}
                />
              </button>

              {activeMenu === "learners" && (
                <div className="mt-2 space-y-1 rounded-xl bg-[#F7F9FC] p-2">
                  {learnerLinks.map((item) => {
                    const active = isLinkActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeNavigation}
                        aria-current={active ? "page" : undefined}
                        className={`block rounded-lg px-3 py-3 transition-all duration-200 ${
                          active ? "bg-white text-[#0077E6]" : "hover:bg-white"
                        }`}
                      >
                        <span
                          className={`block text-[13px] font-semibold ${
                            active ? "text-[#0077E6]" : "text-[#243B5A]"
                          }`}
                        >
                          {item.label}
                        </span>

                        <span className="mt-1 block text-xs leading-5 text-slate-500">
                          {item.description}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tutor section */}
            <div className="border-b border-[#EDF0F4] py-3">
              <button
                type="button"
                onClick={() => toggleMenu("tutors")}
                aria-expanded={activeMenu === "tutors"}
                className={mobileTriggerClass("tutors")}
              >
                <span>Become a Tutor</span>

                <ChevronDown
                  size={17}
                  className={`transition-transform duration-200 ${
                    activeMenu === "tutors" ? "rotate-180" : ""
                  }`}
                />
              </button>

              {activeMenu === "tutors" && (
                <div className="mt-2 space-y-1 rounded-xl bg-[#F7F9FC] p-2">
                  {tutorLinks.map((item) => {
                    const active = isLinkActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeNavigation}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center justify-between rounded-lg px-3 py-3 text-[13px] font-medium transition-all duration-200 ${
                          active
                            ? "bg-white text-[#0077E6]"
                            : "text-[#43536A] hover:bg-white hover:text-[#0077E6]"
                        }`}
                      >
                        {item.label}

                        <ArrowRight
                          size={14}
                          className={
                            active ? "text-[#0077E6]" : "text-slate-300"
                          }
                        />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile About link */}
            <div className="border-b border-[#EDF0F4] py-3">
              <Link
                href="/about"
                onClick={closeNavigation}
                aria-current={pathname === "/about" ? "page" : undefined}
                className={mobileDirectLinkClass(pathname === "/about")}
              >
                About us
              </Link>
            </div>

            {/* Mobile actions */}
            {!loading && !user && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={closeNavigation}
                  className="flex h-12 items-center justify-center rounded-xl border border-[#DCE4ED] text-sm font-semibold text-[#102A56] transition-all duration-200 hover:border-[#B8D5F5] hover:bg-[#F0F7FF] hover:text-[#0077E6]"
                >
                  Log in
                </Link>

                <Link
                  href="/discover"
                  onClick={closeNavigation}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0077E6] text-sm font-semibold text-white transition-all duration-200 hover:bg-[#0066C7]"
                >
                  Find a tutor
                  <ArrowRight size={15} />
                </Link>
              </div>
            )}

            {loading && (
              <div className="mt-5 h-12 animate-pulse rounded-xl bg-slate-100" />
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default SiteHeader;
