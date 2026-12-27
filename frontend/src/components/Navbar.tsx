"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CandlestickChart,
  Compass,
  FlaskConical,
  GitCompare,
  Newspaper,
  PlayCircle,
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
        <span className="sim-tag">Simulated</span>
      </nav>
    </div>
  );
}
