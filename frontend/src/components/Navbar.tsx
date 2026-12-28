"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CandlestickChart,
  Compass,
  FlaskConical,
  GitCompare,
  Moon,
  Newspaper,
  PlayCircle,
  Sun,
  Target,
  Wallet,
} from "lucide-react";

const MAIN_LINKS = [
  { href: "/", label: "Overview", Icon: Compass },
  { href: "/replay", label: "Replay", Icon: PlayCircle },
  { href: "/models", label: "Models", Icon: GitCompare },
  { href: "/simulation", label: "Simulation", Icon: Wallet },
  { href: "/predictions", label: "Predictions", Icon: Target },
  { href: "/unseen-test", label: "Unseen test", Icon: FlaskConical },
];

const DATA_LINKS = [
  { href: "/market", label: "Market", Icon: BarChart3 },
  { href: "/news", label: "News", Icon: Newspaper },
];

export function Navbar() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("theme");
    const initial: "light" | "dark" =
      saved === "light" || saved === "dark"
        ? saved
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
  }, []);

  const toggleTheme = () => {
    const next: "light" | "dark" = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("theme", next);
  };

  return (
    <div className="navbar-wrap">
      <nav className="navbar" aria-label="Dashboard pages">
        <span className="brand">
          <CandlestickChart size={18} strokeWidth={1.75} aria-hidden="true" />
          Does news help predict the market?
        </span>
        <div className="nav-links">
          {MAIN_LINKS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={`icon-inline ${pathname === href ? "active" : ""}`}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              {label}
            </Link>
          ))}
          <span className="nav-group-label" title="Background data (not model results)">
            Background data:
          </span>
          {DATA_LINKS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={`icon-inline ${pathname === href ? "active" : ""}`}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              {label}
            </Link>
          ))}
          <Link
            href="/methodology"
            className={`icon-inline ${pathname === "/methodology" ? "active" : ""}`}
          >
            <BookOpen size={15} strokeWidth={1.75} aria-hidden="true" />
            Methodology
          </Link>
        </div>
        <div className="nav-right">
          <button
            type="button"
            className="btn icon-inline"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? (
              <Moon size={14} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Sun size={14} strokeWidth={1.75} aria-hidden="true" />
            )}
            {theme === "light" ? "Dark" : "Light"}
          </button>
          <span className="sim-tag">Simulated</span>
        </div>
      </nav>
    </div>
  );
}
