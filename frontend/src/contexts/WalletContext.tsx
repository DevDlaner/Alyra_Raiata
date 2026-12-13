"use client";
import { BrowserProvider, type Eip1193Provider } from "ethers";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { NETWORKS, type NetworkKey } from "@/config/networks";
import { contracts, errorMessage, readProvider } from "@/lib/contracts";
type Ethereum = Eip1193Provider & {
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    handler: (...args: unknown[]) => void,
  ) => void;
};
function injected(): Ethereum | undefined {
  return typeof window === "undefined"
    ? undefined
    : (window as Window & { ethereum?: Ethereum }).ethereum;
}
type Wallet = {
  network: NetworkKey;
  setNetwork: (key: NetworkKey) => void;
  account: string;
  walletChain: bigint | null;
  correctChain: boolean;
  balances: readonly bigint[];
  balancesKnown: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchChain: () => Promise<void>;
  refresh: () => void;
  revision: number;
  signer: () => Promise<Awaited<ReturnType<BrowserProvider["getSigner"]>>>;
  error: string;
  switchAccount: () => Promise<void>;
};
const WalletContext = createContext<Wallet | null>(null);
export function WalletProvider({ children }: { children: ReactNode }) {
  const [network, setNetwork] = useState<NetworkKey>("sepolia");
  const [account, setAccount] = useState("");
  const [walletChain, setWalletChain] = useState<bigint | null>(null);
  const [snapshot, setSnapshot] = useState<{
    key: string;
    values: bigint[];
  } | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const refresh = useCallback(() => setRevision((v) => v + 1), []);
  const correctChain = walletChain === NETWORKS[network].chainId;
  const balanceKey = `${network}:${account}:${revision}`;
  const balancesKnown = Boolean(account && snapshot?.key === balanceKey);
  const balances = useMemo(
    () => (balancesKnown && snapshot ? snapshot.values : [0n, 0n, 0n]),
    [balancesKnown, snapshot],
  );
  useEffect(() => {
    const eth = injected();
    if (!eth) return;
    let active = true;
    const sync = async () => {
      try {
        const [accounts, chain] = await Promise.all([
          eth.request({ method: "eth_accounts" }),
          eth.request({ method: "eth_chainId" }),
        ]);
        if (!active) return;
        setAccount((accounts as string[])[0] || "");
        setWalletChain(BigInt(chain as string));
      } catch (e) {
        if (active) setError(errorMessage(e));
      }
    };
    const changed = () => {
      void sync();
    };
    eth.on?.("accountsChanged", changed);
    eth.on?.("chainChanged", changed);
    void sync();
    return () => {
      active = false;
      eth.removeListener?.("accountsChanged", changed);
      eth.removeListener?.("chainChanged", changed);
    };
  }, []);
  useEffect(() => {
    if (!account) return;
    let active = true;
    const provider = readProvider(network);
    const load = async () => {
      try {
        const { assets } = contracts(network, provider);
        const values = await Promise.all(
          [0n, 1n, 2n].map(
            (id) => assets.balanceOf(account, id) as Promise<bigint>,
          ),
        );
        if (active) setSnapshot({ key: balanceKey, values });
      } catch (e) {
        if (active) {
          setSnapshot(null);
          setError(errorMessage(e));
        }
      }
    };
    void load();
    return () => {
      active = false;
      provider.destroy();
    };
  }, [account, network, balanceKey]);
  const connect = useCallback(async () => {
    setError("");
    try {
      const eth = injected();
      if (!eth) throw new Error("Install MetaMask to connect a wallet.");
      const accounts = (await eth.request({
        method: "eth_requestAccounts",
      })) as string[];
      const chain = (await eth.request({ method: "eth_chainId" })) as string;
      setAccount(accounts[0] || "");
      setWalletChain(BigInt(chain));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  const switchAccount = useCallback(async () => {
    setError("");
    try {
      const eth = injected();
      if (!eth) throw new Error("Install MetaMask first.");
      await eth.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
      await connect();
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [connect]);
  const disconnect = useCallback(() => {
    setAccount("");
    setSnapshot(null);
    setError("");
  }, []);
  const switchChain = useCallback(async () => {
    setError("");
    try {
      const eth = injected();
      if (!eth) throw new Error("Install MetaMask first.");
      const n = NETWORKS[network];
      const chainId = `0x${n.chainId.toString(16)}`;
      try {
        await eth.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId }],
        });
      } catch (e) {
        if ((e as { code?: number }).code !== 4902) throw e;
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId,
              chainName: n.name,
              rpcUrls: [n.rpcUrl],
              nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            },
          ],
        });
        await eth.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId }],
        });
      }
      setWalletChain(
        BigInt((await eth.request({ method: "eth_chainId" })) as string),
      );
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [network]);
  const signer = useCallback(async () => {
    const eth = injected();
    if (!eth || !account) throw new Error("Connect your wallet first.");
    const provider = new BrowserProvider(eth);
    if ((await provider.getNetwork()).chainId !== NETWORKS[network].chainId)
      throw new Error("Switch your wallet to the selected network first.");
    return provider.getSigner(account);
  }, [account, network]);
  const value = useMemo(
    () => ({
      network,
      setNetwork,
      account,
      walletChain,
      correctChain,
      balances,
      balancesKnown,
      connect,
      switchAccount,
      disconnect,
      switchChain,
      refresh,
      revision,
      signer,
      error,
    }),
    [
      network,
      account,
      walletChain,
      correctChain,
      balances,
      balancesKnown,
      connect,
      switchAccount,
      disconnect,
      switchChain,
      refresh,
      revision,
      signer,
      error,
    ],
  );
  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}
export function useWallet() {
  const value = useContext(WalletContext);
  if (!value) throw new Error("WalletProvider is missing.");
  return value;
}
