"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Wordmark } from "./wordmark";
import { RequestBell } from "@/components/notifications/request-bell";
import { ProfileControl } from "@/components/profile/profile-control";
import { SettingsPopover } from "@/components/home/settings-popover";
import { useHomePreferences, DEFAULT_HOME_PREFERENCES } from "@/components/home/use-home-preferences";

const links = [
  ["friends", "/friends", "Friends"],
  ["history", "/history", "History"],
  ["leaderboard", "/leaderboard", "Leaderboard"],
  ["profile", "/profile/stats", "Profile"],
] as const;

export function ProductHeader({ current, trailing }: {
  current?: "home" | "play" | "friends" | "history" | "leaderboard" | "profile";
  trailing?: ReactNode;
}) {
  const pathname = usePathname();
  const panelId = useId();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [settingsPath, setSettingsPath] = useState<string | null>(null);
  const [preferences, setPreferences] = useHomePreferences();
  const open = openPath === pathname;
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element) || target.closest(".profile-overlay,.qd-request-toast")) return;
      if (!header.current?.contains(target)) setOpenPath(null);
    }
    function keyboard(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.querySelector(".profile-overlay")) return;
      setOpenPath(null);
      trigger.current?.focus();
    }
    const media = window.matchMedia("(max-width: 850px)");
    function resize() { if (!media.matches) setOpenPath(null); }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", keyboard);
    media.addEventListener("change", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", keyboard);
      media.removeEventListener("change", resize);
    };
  }, [open]);

  const active = current ?? (pathname === "/" ? "home" : pathname.startsWith("/profile/") ? "profile" : pathname.startsWith("/history") ? "history" : undefined);
  return (
    <header ref={header} className="product-header" data-menu-open={open}>
      <div className="page-shell product-header-inner">
        <Wordmark current={active === "home"} onClick={() => setOpenPath(null)} />
        <button ref={trigger} className="qd-menu-trigger" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls={panelId} onClick={() => setOpenPath(open ? null : pathname)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
            <g key={String(open)} className="qd-icon-swap">{open ? <path d="m6 6 12 12M18 6 6 18"/> : <path d="M4 6h16M4 12h16M4 18h16"/>}</g>
          </svg>
          <span className="qd-menu-pending" aria-hidden="true" />
        </button>
        <div id={panelId} className="qd-nav-content">
          <nav aria-label="Primary" className="product-nav">
            {links.map(([id, href, label]) => (
              <Link key={id} href={href} aria-current={active === id ? "page" : undefined} onClick={() => setOpenPath(null)}>
                {label}
                {active === id && <span className="product-nav-indicator" aria-hidden="true" />}
              </Link>
            ))}
          </nav>
          <div className="product-header-trailing qd-header-requests">
            {trailing}
            <SettingsPopover open={settingsPath === pathname} preferences={preferences}
              onOpenChange={value => setSettingsPath(value ? pathname : null)}
              onChange={setPreferences} onReset={() => setPreferences(DEFAULT_HOME_PREFERENCES)} />
            <ProfileControl onOpen={() => setSettingsPath(null)} />
            <RequestBell onViewNotification={() => setOpenPath(pathname)} />
          </div>
        </div>
      </div>
    </header>
  );
}
