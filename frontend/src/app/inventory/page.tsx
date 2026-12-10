"use client";
import Image from "next/image";
import { useState } from "react";
import { isAddress } from "ethers";
import { EDITIONS } from "@/config/networks";
import { useWallet } from "@/contexts/WalletContext";
import { contracts, errorMessage, positiveInteger } from "@/lib/contracts";
import styles from "./inventory.module.css";
function AssetCard({ edition, balance }: { edition: typeof EDITIONS[number]; balance: bigint }) {
    const w = useWallet();
    const [destination, setDestination] = useState("");
    const [quantity, setQuantity] = useState("1");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    async function execute(burn: boolean) {
        setError(""); setMessage("");
        try {
            const qty = positiveInteger(quantity);
            if (qty > balance) throw new Error("Insufficient token balance.");
            if (!burn && !isAddress(destination)) throw new Error("Enter a valid recipient address.");
            if (burn && !window.confirm(`Permanently burn ${qty} ${edition.name} token(s)?`)) return;
            setBusy(true);
            const { assets } = contracts(w.network, await w.signer());
            const tx = burn ? await assets.burn(edition.id, qty) : await assets.safeTransferFrom(w.account, destination, edition.id, qty, "0x");
            setMessage(`Submitted: ${tx.hash}`);
            await tx.wait();
            setMessage("Transaction confirmed.");
            w.refresh();
        } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
    }
    return <article className={`panel ${styles.asset}`}><Image className="nft-image" src={edition.image} alt={edition.name} width={800} height={1000}/><div className="stack"><h2 style={{ color: edition.color }}>{edition.name}</h2><p>Owned: <strong>{balance.toString()}</strong></p><label className="field">Quantity<input className="input" type="number" min="1" step="1" value={quantity} onChange={e => setQuantity(e.target.value)}/></label><label className="field">Recipient address<input className="input" value={destination} onChange={e => setDestination(e.target.value)} placeholder="0x…"/></label><div className="actions"><button className="button" disabled={!w.correctChain || busy || balance === 0n} onClick={() => void execute(false)}>Transfer</button><button className="button danger" disabled={!w.correctChain || busy || balance === 0n} onClick={() => void execute(true)}>Burn</button></div>{message && <p className="notice" role="status">{message}</p>}{error && <p className="notice error" role="alert">{error}</p>}</div></article>;
}
export default function Inventory() {
    const w = useWallet();
    return <><div className="page-heading"><span className="eyebrow">ERC-1155</span><h1>My inventory</h1><p className="muted">View and manage the assets held by your wallet.</p><div className="actions"><button className="button secondary" onClick={w.refresh}>Refresh balances</button></div></div>{!w.account ? <div className="panel stack"><p>Connect your wallet to view your inventory.</p><div><button className="button" onClick={() => void w.connect()}>Connect wallet</button></div></div> : !w.balancesKnown ? <p className="notice">Loading balances or waiting for the network…</p> : <div className={styles.grid}>{EDITIONS.map((edition, index) => <AssetCard key={`${w.network}:${w.account}:${edition.id}`} edition={edition} balance={w.balances[index]}/>)}</div>}</>;
}
