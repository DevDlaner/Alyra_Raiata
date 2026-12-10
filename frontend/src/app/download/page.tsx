import styles from "./download.module.css";
export default function Download() {
    return <><div className="page-heading"><span className="eyebrow">Software distribution</span><h1>Download</h1><p className="muted">Downloading the application is independent of owning a license. License verification belongs to the application itself.</p></div><div className={styles.grid}>{["Windows", "Android"].map(platform => <article key={platform} className="panel stack"><h2>{platform}</h2><p className="muted">Demo application not yet available.</p><div><button className="button" disabled>Coming soon</button></div></article>)}</div></>;
}
