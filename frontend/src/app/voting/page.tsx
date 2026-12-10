"use client";
import { useWallet } from "@/contexts/WalletContext";
import styles from "./voting.module.css";
export default function Voting() {
    const w = useWallet();
    const known = w.balancesKnown;
    const standard = w.balances[1];
    const collector = w.balances[2];
    return <><div className="page-heading"><span className="eyebrow">Planned feature · Preview</span><h1>Community voting</h1><p className="muted">Illustration of future community governance using real token balances. Voting is not implemented.</p></div><div className={styles.grid}><article className="panel stack"><h2>Standard</h2><p className={styles.number}>{known ? `${standard} × 1` : "—"}</p><p className="muted">One vote per token</p></article><article className="panel stack"><h2>Collector</h2><p className={styles.number}>{known ? `${collector} × 3` : "—"}</p><p className="muted">Three votes per token</p></article><article className="panel stack"><h2>Future voting power</h2><p className={styles.number}>{known ? (standard + collector * 3n).toString() : "—"}</p><button className="button secondary" onClick={w.refresh}>Refresh balances</button></article></div><section className={`panel stack ${styles.proposal}`}><h2>Example proposal</h2><p>Which feature should we develop next?</p><p className="muted">Multiplayer · VR support · New content</p><div><button className="button" disabled>Voting unavailable</button></div>{!w.account && <p className="muted">Connect a wallet to preview your voting power.</p>}</section></>;
}
