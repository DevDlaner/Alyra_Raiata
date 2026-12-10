"use client";
import { useEffect, useState } from "react";
import { formatEther, formatUnits, type ContractTransactionResponse } from "ethers";
import { NETWORKS } from "@/config/networks";
import { useWallet } from "@/contexts/WalletContext";
import { contracts, errorMessage, positiveInteger, readProvider } from "@/lib/contracts";
import styles from "./founder.module.css";
type Settings = { min: bigint; max: bigint; bounds: boolean; paused: boolean; standard: boolean; collector: boolean; treasury: string; balance: bigint; price: string; age: bigint };
function Administration() {
    const w = useWallet();
    const [settings, setSettings] = useState<Settings | null>(null);
    const [minimum, setMinimum] = useState("");
    const [maximum, setMaximum] = useState("");
    const [enabled, setEnabled] = useState(true);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    useEffect(() => {
        const provider = readProvider(w.network);
        let active = true;
        const load = async () => {
            try {
                const { oracle, shop } = contracts(w.network, provider);
                const [min, max, bounds, paused, standard, collector, treasury, balance, age] = await Promise.all([oracle.minEthPrice(), oracle.maxEthPrice(), oracle.priceBoundsEnabled(), shop.paused(), shop.getProduct(1n), shop.getProduct(2n), shop.treasury(), provider.getBalance(NETWORKS[w.network].shop), oracle.maxPriceAge()]);
                let price = "Unavailable";
                try { const data = await oracle.getEthPrice(); price = `$${formatUnits(data[0], Number(data[1]))}`; } catch (e) { price = errorMessage(e); }
                if (active) { setSettings({ min, max, bounds, paused, standard: standard.enabled, collector: collector.enabled, treasury, balance, price, age }); setMinimum(min.toString()); setMaximum(max.toString()); setEnabled(bounds); setError(""); }
            } catch (e) { if (active) { setSettings(null); setError(errorMessage(e)); } }
        };
        void load();
        return () => { active = false; provider.destroy(); };
    }, [w.network, w.revision]);
    async function run(action: (c: ReturnType<typeof contracts>) => Promise<ContractTransactionResponse>) {
        setBusy(true); setError(""); setMessage("");
        try {
            const c = contracts(w.network, await w.signer());
            const tx = await action(c);
            setMessage(`Submitted: ${tx.hash}`);
            await tx.wait();
            setMessage("Transaction confirmed.");
            w.refresh();
        } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
    }
    const disabled = busy || !w.correctChain;
    return <div className="stack"><div className="actions"><button className="button secondary" onClick={w.refresh}>Refresh settings</button></div>{error && <p className="notice error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}{!settings ? <p className="notice">Loading configuration…</p> : <div className={styles.grid}><section className="panel stack"><h2>Oracle settings</h2><p>Current ETH/USD: {settings.price}</p><p className="muted">Maximum data age: {settings.age.toString()} seconds</p><label className="field">Minimum USD<input className="input" type="number" min="1" step="1" value={minimum} onChange={e => setMinimum(e.target.value)}/></label><label className="field">Maximum USD<input className="input" type="number" min="1" step="1" value={maximum} onChange={e => setMaximum(e.target.value)}/></label><label><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)}/> Enable price bounds</label><div><button className="button" disabled={disabled} onClick={() => void run(c => c.oracle.setPriceBounds(positiveInteger(minimum), positiveInteger(maximum), enabled))}>Update bounds</button></div></section><section className="panel stack"><h2>Sales management</h2><p>Shop: <strong>{settings.paused ? "Paused" : "Open"}</strong></p><div><button className="button" disabled={disabled} onClick={() => void run(c => settings.paused ? c.shop.unpause() : c.shop.pause())}>{settings.paused ? "Resume sales" : "Pause sales"}</button></div>{[{ id: 1n, name: "Standard", active: settings.standard }, { id: 2n, name: "Collector", active: settings.collector }].map(p => <div key={p.name} className={styles.product}><span>{p.name}: {p.active ? "Enabled" : "Disabled"}</span><button className="button secondary" disabled={disabled} onClick={() => void run(c => c.shop.setProductEnabled(p.id, !p.active))}>{p.active ? "Disable" : "Enable"}</button></div>)}</section><section className="panel stack"><h2>Treasury</h2><p className="muted">Fixed destination</p><p className={styles.address}>{settings.treasury}</p><p>Shop balance: <strong>{formatEther(settings.balance)} ETH</strong></p><div><button className="button" disabled={disabled || settings.balance === 0n} onClick={() => { if (window.confirm("Transfer all shop funds to the configured treasury?")) void run(c => c.shop.withdraw()); }}>Withdraw to treasury</button></div></section></div>}</div>;
}
export default function Founder() {
    const w = useWallet();
    return <><div className="page-heading"><span className="eyebrow">Founder token required</span><h1>Founder administration</h1><p className="muted">Manage oracle configuration, product availability and shop receipts.</p></div>{!w.account ? <p className="notice">Connect a Founder wallet.</p> : !w.balancesKnown ? <p className="notice">Checking Founder ownership…</p> : w.balances[0] === 0n ? <p className="notice error">Founder token required. Access denied.</p> : <Administration key={`${w.network}:${w.account}`}/>}</>;
}
