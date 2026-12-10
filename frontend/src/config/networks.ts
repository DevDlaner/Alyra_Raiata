import localDeployment from "./local-deployment.json";
export type NetworkKey = "local" | "sepolia";
const localAddresses: Record<string, string> = localDeployment;
export const NETWORKS = {
    local: {
        name: "Local Hardhat", chainId: 31337n, rpcUrl: "http://127.0.0.1:8545", gateway: "http://127.0.0.1:8080/ipfs/",
        assets: localAddresses["RaiataAssetsModule#RaiataAssets"] || "", oracle: localAddresses["RaiataOracleModule#RaiataOracle"] || "", shop: localAddresses["RaiataShopModule#RaiataShop"] || ""
    },
    sepolia: {
        name: "Ethereum Sepolia", chainId: 11155111n, rpcUrl: process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com", gateway: process.env.NEXT_PUBLIC_IPFS_GATEWAY || "https://ipfs.io/ipfs/",
        assets: "0xd50deb26a5be4aa164eb5f304e533d9643b18886", oracle: "0x1bec40a6c0b20f8572147f762dbdef57feaedd04", shop: "0xe2aebd6dc07d14512abf24a1b201cc3795a58e1a"
    }
} as const;
export const EDITIONS = [
    { id: 0n, name: "Founder", image: "/images/nfts/founder.jpg", color: "var(--founder)", description: "Project administration rights." },
    { id: 1n, name: "Standard", image: "/images/nfts/standard.jpg", color: "var(--primary-light)", description: "Transferable digital software license." },
    { id: 2n, name: "Collector", image: "/images/nfts/collector.jpg", color: "var(--collector)", description: "Limited edition with additional planned privileges." }
] as const;
