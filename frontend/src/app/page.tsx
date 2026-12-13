import Image from "next/image";
import Link from "next/link";
import styles from "./page.module.css";
export default function Home() {
    return (
        <div className={styles.home}>
            <section className={styles.hero}>
                <span className="eyebrow">Blockchain-powered digital distribution</span>
                <h1>A marketplace for<br/>transferable digital licenses.</h1>
                <p className="muted">A platform concept for independent game and software developers. Buy, hold and transfer digital licenses directly from your wallet.</p>
            </section>
            <section className={styles.marketplace} aria-labelledby="marketplace-title">
                <div className={styles.heading}>
                    <h2 id="marketplace-title">Explore projects</h2>
                    <span className="tag">Sepolia testnet · MVP</span>
                </div>
                <article className={`panel ${styles.project}`}>
                    <div className="stack">
                        <span className={styles.available}>Available now · Demo project</span>
                        <h2>Alyra - RAIATA</h2>
                        <p className="muted">Discover our first project: transferable software licenses powered by ERC-1155, with prices in USD and payments in ETH.</p>
                        <div className="actions">
                            <span className="tag">Standard</span>
                            <span className="tag">Limited Collector</span>
                        </div>
                        <div className="actions">
                            <Link className="button" href="/shop">Explore project</Link>
                            <Link className="button secondary" href="/download">Download</Link>
                        </div>
                    </div>
                    <div className={styles.art}>
                        <Image src="/images/nfts/standard.jpg" alt="Standard license" width={800} height={1000}/>
                        <Image src="/images/nfts/collector.jpg" alt="Collector license" width={800} height={1000}/>
                    </div>
                </article>
            </section>
            <section className={styles.features} aria-label="Future platform features">
                <article className={`panel ${styles.future}`}>
                    <span className="tag">Planned · Outside the MVP</span>
                    <h2>Manage your project</h2>
                    <p className="muted">Publish your own game or software, define license editions and manage your sales through a dedicated creator space.</p>
                </article>
                <article className={`panel ${styles.future}`}>
                    <span className="tag">Planned · Outside the MVP</span>
                    <h2>Second-hand marketplace</h2>
                    <p className="muted">Buy and resell eligible licenses between users. Wallet-to-wallet transfers are already supported; integrated resale is a future feature.</p>
                </article>
            </section>
        </div>
    );
}
