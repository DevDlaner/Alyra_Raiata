"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/contexts/WalletContext";
import type { NetworkKey } from "@/config/networks";
import styles from "./Header.module.css";
const links = [
  { href: "/", name: "Home" },
  { href: "/shop", name: "Shop" },
  { href: "/inventory", name: "Inventory" },
  { href: "/voting", name: "Voting" },
  { href: "/download", name: "Download" },
];
export default function Header() {
  const pathname = usePathname();
  const w = useWallet();
  const nav =
    w.balancesKnown && w.balances[0] > 0n
      ? [...links, { href: "/founder", name: "Founder" }]
      : links;
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" aria-label="RAIATA Studio home">
          <Image
            className={styles.logo}
            src="/images/logo.webp"
            alt="RAIATA Studio"
            width={1754}
            height={897}
            priority
          />
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          {nav.map((link) =>
            link.href === "/voting" ? (
              <span
                key={link.href}
                className={styles.disabled}
                aria-disabled="true"
                title="Coming soon"
              >
                {link.name}
              </span>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={pathname === link.href ? styles.active : undefined}
              >
                {link.name}
              </Link>
            ),
          )}
        </nav>
        <div className={styles.wallet}>
          <select
            className="input"
            aria-label="Blockchain network"
            value={w.network}
            onChange={(e) => w.setNetwork(e.target.value as NetworkKey)}
          >
            <option value="sepolia">Sepolia</option>
            <option value="local">Local</option>
          </select>
          {w.account ? (
            <>
              <button
                className="button secondary"
                onClick={w.disconnect}
                title={w.account}
              >
                {w.account.slice(0, 6)}…{w.account.slice(-4)}
              </button>
              <button
                className="button secondary"
                onClick={() => void w.switchAccount()}
              >
                Switch account
              </button>
            </>
          ) : (
            <button className="button" onClick={() => void w.connect()}>
              Connect wallet
            </button>
          )}
        </div>
      </div>
      {w.account && !w.correctChain && (
        <div className={styles.warning}>
          Wallet on a different network.{" "}
          <button
            className="button secondary"
            onClick={() => void w.switchChain()}
          >
            Switch network
          </button>
        </div>
      )}
      {w.error && (
        <div className={styles.warning} role="status">
          {w.error}
        </div>
      )}
    </header>
  );
}
