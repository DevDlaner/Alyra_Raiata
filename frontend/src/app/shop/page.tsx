"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { EDITIONS, NETWORKS, type NetworkKey } from "@/config/networks";
import { useWallet } from "@/contexts/WalletContext";
import { contracts, errorMessage, positiveInteger, readProvider } from "@/lib/contracts";
import styles from "./shop.module.css";
const REFRESH_SECONDS = 30;
type Edition = typeof EDITIONS[number];
type Supply = { maxSupply: bigint; minted: bigint; circulating: bigint };
type Product = { priceUsdCents: bigint; enabled: boolean };
type OraclePrice = { price: bigint; decimals: number; updatedAt: bigint };
type ShopData = {
    blockNumber: number;
    blockTimestamp: number;
    feedAddress: string;
    maxAge: bigint;
    oraclePrice: OraclePrice | null;
    oracleIssue: string;
    supplies: Supply[];
    products: Product[];
    paused: boolean;
};
type Snapshot = { key: string; data: ShopData | null; error: string; nextRefreshAt: number };
function fixedAmount(value: bigint, decimals: number, precision: number) {
    const scale = 10n ** BigInt(Math.abs(decimals - precision));
    const scaled = decimals > precision ? (value + scale / 2n) / scale : value * scale;
    const unit = 10n ** BigInt(precision);
    return `${scaled / unit}.${(scaled % unit).toString().padStart(precision, "0")}`;
}
function duration(seconds: bigint) {
    const hours = seconds / 3600n;
    const minutes = seconds % 3600n / 60n;
    return `${hours > 0n ? `${hours}h ` : ""}${minutes}m ${seconds % 60n}s`;
}
function useShopData(network: NetworkKey, revision: number) {
    const key = `${network}:${revision}`;
    const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
    useEffect(() => {
        let active = true;
        let timer: ReturnType<typeof setTimeout>;
        const provider = readProvider(network);
        async function load() {
            let data: ShopData | null = null;
            let error = "";
            try {
                const block = await provider.getBlock("latest");
                if (!block) throw new Error("Latest block unavailable.");
                if (!active) return;
                const { assets, oracle, shop } = contracts(network, provider);
                const blockTag = { blockTag: block.number };
                const [feedAddress, maxAge, priceResult, supplies, products, paused] = await Promise.all([
                    oracle.priceFeed(blockTag) as Promise<string>,
                    oracle.maxPriceAge(blockTag) as Promise<bigint>,
                    (async () => {
                        try {
                            const price = await oracle.getEthPrice(blockTag);
                            return { value: { price: price.price as bigint, decimals: Number(price.decimals), updatedAt: price.updatedAt as bigint }, issue: "" };
                        } catch (e) {
                            return { value: null, issue: errorMessage(e) };
                        }
                    })(),
                    Promise.all(EDITIONS.map(async edition => {
                        const [asset, circulating] = await Promise.all([assets.getAsset(edition.id, blockTag), assets.totalSupply(edition.id, blockTag)]);
                        return { maxSupply: asset.maxSupply as bigint, minted: asset.totalMinted as bigint, circulating: circulating as bigint };
                    })),
                    Promise.all(EDITIONS.slice(1).map(async edition => {
                        const product = await shop.getProduct(edition.id, blockTag);
                        return { priceUsdCents: product.priceUsdCents as bigint, enabled: product.enabled as boolean };
                    })),
                    shop.paused(blockTag) as Promise<boolean>
                ]);
                data = { blockNumber: block.number, blockTimestamp: block.timestamp, feedAddress, maxAge, oraclePrice: priceResult.value, oracleIssue: priceResult.issue, supplies, products, paused };
            } catch (e) {
                error = errorMessage(e);
            }
            if (!active) return;
            const nextRefreshAt = Date.now() + REFRESH_SECONDS * 1000;
            setSnapshot({ key, data, error, nextRefreshAt });
            timer = setTimeout(() => void load(), REFRESH_SECONDS * 1000);
        }
        void load();
        return () => {
            active = false;
            clearTimeout(timer);
            provider.destroy();
        };
    }, [network, key]);
    return snapshot?.key === key ? snapshot : null;
}
function Countdown({ nextRefreshAt }: { nextRefreshAt: number }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(timer);
    }, []);
    const remaining = Math.min(REFRESH_SECONDS, Math.max(0, Math.ceil((nextRefreshAt - now) / 1000)));
    return <strong className={styles.timer}>{remaining > 0 ? `00:${remaining.toString().padStart(2, "0")}` : "Refreshing…"}</strong>;
}
function OraclePanel({ snapshot, network, refresh }: { snapshot: Snapshot | null; network: NetworkKey; refresh: () => void }) {
    const data = snapshot?.data;
    const price = data?.oraclePrice;
    return (
        <section className={`panel stack ${styles.oracle}`}>
            <div className={styles.oracleHeading}>
                <div><span className="eyebrow">ETH/USD Price Feed</span><h2>{network === "sepolia" ? "Chainlink Oracle" : "Mock Price Feed"}</h2></div>
                <span className={price ? styles.valid : styles.invalid}>{price ? "Validated on-chain" : snapshot ? "Price unavailable" : "Reading…"}</span>
            </div>
            <div className={styles.oracleGrid}>
                <div><p className="muted">ETH reference price</p><strong className={styles.reference}>{price ? `$${fixedAmount(price.price, price.decimals, 2)}` : "—"}</strong></div>
                <div><p className="muted">Next application refresh</p>{snapshot ? <Countdown nextRefreshAt={snapshot.nextRefreshAt}/> : <strong className={styles.timer}>Reading…</strong>}</div>
                <div><p className="muted">Last feed update (UTC)</p><strong>{price ? new Date(Number(price.updatedAt) * 1000).toISOString().replace("T", " ").slice(0, 19) : "—"}</strong></div>
                <div><p className="muted">Age at validation / Maximum</p><strong>{price && data ? `${duration(BigInt(data.blockTimestamp) - price.updatedAt)} / ${duration(data.maxAge)}` : data ? `— / ${duration(data.maxAge)}` : "—"}</strong></div>
            </div>
            {snapshot?.error && <p className="notice error" role="alert">{snapshot.error}</p>}
            {data?.oracleIssue && <p className="notice error" role="alert">Oracle price rejected or unavailable: {data.oracleIssue}</p>}
            <div className="actions">
                <button className="button secondary" onClick={refresh}>Refresh now</button>
                {data && network === "sepolia" && <a className="text-link" href={`https://sepolia.etherscan.io/address/${data.feedAddress}`} target="_blank" rel="noopener noreferrer">View Chainlink feed</a>}
                {data && <span className="muted">Block #{data.blockNumber}</span>}
            </div>
            <p className="muted">The application reads on-chain data every {REFRESH_SECONDS} seconds after each completed refresh. The feed publishes independently. Prices are checked again before purchase.</p>
        </section>
    );
}
function SupplyStats({ supply }: { supply: Supply | undefined }) {
    if (!supply) return <p className="muted">Supply data unavailable.</p>;
    const burned = supply.minted - supply.circulating;
    if (supply.maxSupply === 0n) return <div className={styles.supply}><span className="tag">Unlimited issuance</span><p>In circulation: <strong>{supply.circulating.toString()}</strong></p><p className="muted">Minted: {supply.minted.toString()} · Burned: {burned.toString()}</p></div>;
    const available = supply.maxSupply - supply.minted;
    const percent = (value: bigint) => Number(value * 10000n / supply.maxSupply) / 100;
    return (
        <div className={styles.supply}>
            <p><strong>{available.toString()} / {supply.maxSupply.toString()}</strong> remaining to mint</p>
            <div className={styles.supplyBar} role="img" aria-label={`${available} remaining, ${supply.circulating} circulating, ${burned} burned`}>
                <span className={styles.available} style={{ width: `${percent(available)}%` }}/>
                <span className={styles.circulating} style={{ width: `${percent(supply.circulating)}%` }}/>
                <span className={styles.burned} style={{ width: `${percent(burned)}%` }}/>
            </div>
            <div className={styles.legend}><span><i className={styles.available}/>Available: {available.toString()}</span><span><i className={styles.circulating}/>Circulating: {supply.circulating.toString()}</span><span><i className={styles.burned}/>Burned: {burned.toString()}</span></div>
            <p className="muted">Historically minted: {supply.minted.toString()} / {supply.maxSupply.toString()}. Burning does not restore issuance capacity.</p>
        </div>
    );
}
function FounderCard({ supply }: { supply: Supply | undefined }) {
    const edition = EDITIONS[0];
    return (
        <article className={`panel ${styles.founder}`}>
            <Image className="nft-image" src={edition.image} alt="Founder token" width={800} height={1000}/>
            <div className="stack">
                <h2 style={{ color: edition.color }}>Founder Edition</h2>
                <p className="muted">Project administration rights follow token ownership.</p>
                <div><span className="tag">Not for sale</span></div>
                <p>Existing tokens: <strong>{supply ? supply.circulating.toString() : "—"}</strong></p>
            </div>
        </article>
    );
}
function ProductCard({ edition, data, product, supply }: { edition: Edition; data: ShopData | null; product: Product | undefined; supply: Supply | undefined }) {
    const w = useWallet();
    const [quantity, setQuantity] = useState("1");
    const [quote, setQuote] = useState<{ key: string; wei: bigint | null; issue: string } | null>(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [txHash, setTxHash] = useState("");
    const blockNumber = data?.oraclePrice ? data.blockNumber : null;
    const key = `${w.network}:${blockNumber}:${quantity}:${w.revision}`;
    const current = quote?.key === key && blockNumber !== null ? quote : null;
    const available = supply && supply.maxSupply !== 0n ? supply.maxSupply - supply.minted : null;
    const soldOut = available === 0n;
    const exceedsSupply = available !== null && /^[0-9]+$/.test(quantity) && BigInt(quantity) > available;
    useEffect(() => {
        if (blockNumber === null) return;
        let active = true;
        const provider = readProvider(w.network);
        const timer = setTimeout(async () => {
            try {
                const qty = positiveInteger(quantity);
                const { shop } = contracts(w.network, provider);
                const wei = await shop.getPrice(edition.id, qty, { blockTag: blockNumber }) as bigint;
                if (active) setQuote({ key, wei, issue: "" });
            } catch (e) {
                if (active) setQuote({ key, wei: null, issue: errorMessage(e) });
            }
        }, 200);
        return () => { active = false; clearTimeout(timer); provider.destroy(); };
    }, [w.network, quantity, edition.id, key, blockNumber]);
    async function buy() {
        setBusy(true); setError(""); setMessage(""); setTxHash("");
        try {
            const qty = positiveInteger(quantity);
            const { shop } = contracts(w.network, await w.signer());
            const price = await shop.getPrice(edition.id, qty);
            const tx = await shop.buy(edition.id, qty, { value: price });
            setTxHash(tx.hash);
            setMessage("Transaction submitted.");
            await tx.wait();
            setMessage("Purchase confirmed.");
            w.refresh();
        } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
    }
    return (
        <article className={`panel ${styles.product}`}>
            <Image className="nft-image" src={edition.image} alt={`${edition.name} license`} width={800} height={1000}/>
            <div className="stack">
                <h2 style={{ color: edition.color }}>{edition.name} Edition</h2>
                <p className="muted">{edition.description}</p>
                <SupplyStats supply={supply}/>
                <div className={styles.price}>{product ? `$${fixedAmount(product.priceUsdCents, 2, 2)} / unit` : "—"}</div>
                <label className="field">Quantity<input className="input" type="number" min="1" step="1" max={available?.toString()} value={quantity} disabled={busy || soldOut} onChange={e => setQuantity(e.target.value)}/></label>
                <p>Total: <strong>{current?.wei != null ? `≈ ${fixedAmount(current.wei, 18, 6)} ETH` : "Unavailable"}</strong></p>
                {current?.issue && <p className="notice error">{current.issue}</p>}
                {product && (!product.enabled || data?.paused) && <p className="notice">Purchases currently disabled.</p>}
                {soldOut && <p className="notice">Sold out.</p>}
                {!soldOut && exceedsSupply && <p className="notice error">Quantity exceeds remaining supply.</p>}
                <button className="button" disabled={!w.account || !w.correctChain || !data?.oraclePrice || !product?.enabled || data.paused || current?.wei == null || busy || soldOut || exceedsSupply} onClick={() => void buy()}>{busy ? "Processing…" : "Buy license"}</button>
                {!w.account && <p className="muted">Connect your wallet to purchase.</p>}
                {error && <p className="notice error" role="alert">{error}</p>}
                {(message || txHash) && <div className={`notice ${message === "Purchase confirmed." && !error ? "success" : ""}`} role="status">{message}{txHash && <p>{w.network === "sepolia" ? <a className="text-link" href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noopener noreferrer">View transaction on Etherscan</a> : txHash}</p>}</div>}
            </div>
        </article>
    );
}
export default function Shop() {
    const w = useWallet();
    const snapshot = useShopData(w.network, w.revision);
    const data = snapshot?.data ?? null;
    return (
        <>
            <div className="page-heading"><span className="eyebrow">{NETWORKS[w.network].name}</span><h1>License shop</h1><p className="muted">USD reference prices, converted on-chain into ETH.</p></div>
            <OraclePanel snapshot={snapshot} network={w.network} refresh={w.refresh}/>
            <div className={styles.grid}>{EDITIONS.slice(1).map((edition, index) => <ProductCard key={`${w.network}:${edition.id}`} edition={edition} data={data} product={data?.products[index]} supply={data?.supplies[index + 1]}/>)}</div>
            <FounderCard supply={data?.supplies[0]}/>
        </>
    );
}
