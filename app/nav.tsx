"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore, usd } from "@/lib/store";

const links = [
  { href: "/", label: "Overview" },
  { href: "/market", label: "Marketplace" },
  { href: "/sell", label: "Sell credits" },
  { href: "/keys", label: "API keys" },
  { href: "/playground", label: "Gateway" },
  { href: "/ledger", label: "Ledger" },
];

export default function Nav() {
  const path = usePathname();
  const { creditsUsd } = useStore();
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="logo">
          Lef<span>Token</span>
        </Link>
        <nav className="nav-links">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={path === l.href ? "active" : ""}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="wallet">
          Gateway credits <b>{usd(+creditsUsd.toFixed(4))}</b>
        </div>
      </div>
    </header>
  );
}
