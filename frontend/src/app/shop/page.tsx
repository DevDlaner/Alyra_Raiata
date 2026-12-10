"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { formatEther, formatUnits } from "ethers";
import { EDITIONS, NETWORKS } from "@/config/networks";
import { useWallet } from "@/contexts/WalletContext";
import { contracts, errorMessage, positiveInteger, readProvider } from "@/lib/contracts";
import styles from "./shop.module.css";
function ProductCard({ edition }: { edition: typeof EDITIONS[number] }) {
    const w = useWallet();
    const [quantity, setQuantity] = useState("1");
    const [quote, setQuote] = useState<{ key: string; usd: bigint; wei: bigint | null; enabled: boolean; paused: boolean; issue: string } | null>(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const key = `${w.network}:${quantity}:${w.revision}`;
    const current = quote?.key === key ? quote : null;
    useEffect(() => {
        let active = true;
        const provider = readProvider(w.network);
        const timer = setTimeout(async () => {
            try {
                const { shop } = contracts(w.network, provider);
                const [product, paused] = await Promise.all([shop.getProduct(edition.id), shop.paused()]);
                let wei: bigint | null = null;
                let issue = "";
                try { wei = await shop.getPrice(edition.id, positiveInteger(quantity)); } catch (e) { issue = errorMessage(e); }
                if (active) { setQuote({ key, usd: product.priceUsdCents, wei, enabled: product.enabled, paused, issue }); setError(""); }
            } catch (e) { if (active) { setQuote(null); setError(errorMessage(e)); } }
        }, 200);
        return () => { active = false; clearTimeout(timer); provider.destroy(); };
    }, [w.network, w.revision, quantity, edition.id, key]);
    async function buy() {
        setBusy(true); setError(""); setMessage("");
        try {
            const qty = positiveInteger(quantity);
            const { shop } = contracts(w.network, await w.signer());
            const price = await shop.getPrice(edition.id, qty);
            const tx = await shop.buy(edition.id, qty, { value: price });
            setMessage(`Transaction submitted: ${tx.hash}`);
            await tx.wait();
            setMessage("Purchase confirmed.");
            w.refresh();
        } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
    }
    return <article className={`panel ${styles.product}`}><Image className="nft-image" src={edition.image} alt={`${edition.name} license`} width={800} height={1000}/><div className="stack"><h2 style={{ color: edition.color }}>{edition.name} Edition</h2><p className="muted">{edition.description}</p><div className={styles.price}>{current ? `$${formatUnits(current.usd, 2)} / unit` : "—"}</div><label className="field">Quantity<input className="input" type="number" min="1" step="1" value={quantity} onChange={e => setQuantity(e.target.value)}/></label><p>Total: <strong>{current?.wei != null ? `${formatEther(current.wei)} ETH` : "Unavailable"}</strong></p>{current?.issue && <p className="notice error">{current.issue}</p>}{current && (!current.enabled || current.paused) && <p className="notice">Purchases currently disabled.</p>}<button className="button" disabled={!w.account || !w.correctChain || !current?.enabled || current.paused || current.wei == null || busy} onClick={() => void buy()}>{busy ? "Processing…" : "Buy license"}</button>{!w.account && <p className="muted">Connect your wallet to purchase.</p>}{error && <p className="notice error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}</div></article>;
}
export default function Shop() {
    const w = useWallet();
    return <><div className="page-heading"><span className="eyebrow">{NETWORKS[w.network].name}</span><h1>License shop</h1><p className="muted">USD reference prices, converted on-chain into ETH.</p><div className="actions"><button className="button secondary" onClick={w.refresh}>Refresh prices</button></div></div><div className={styles.grid}>{EDITIONS.slice(1).map(edition => <ProductCard key={edition.id.toString()} edition={edition}/>)}</div></>;
}
