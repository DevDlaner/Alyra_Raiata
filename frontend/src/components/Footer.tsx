"use client";
import { useWallet } from "@/contexts/WalletContext";
import { NETWORKS } from "@/config/networks";
import styles from "./Footer.module.css";
export default function Footer() {
    const { network } = useWallet();
    return <footer className={styles.footer}><span>RAIATA Studio · Alyra certification project</span><span>{NETWORKS[network].name} · Testnet / demonstration only</span></footer>;
}
