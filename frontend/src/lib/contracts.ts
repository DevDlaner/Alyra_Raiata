import { Contract, JsonRpcProvider, type ContractRunner } from "ethers";
import { NETWORKS, type NetworkKey } from "@/config/networks";
const ASSETS_ABI = [
    "function balanceOf(address account, uint256 id) view returns (uint256)",
    "function getAsset(uint256 tokenId) view returns (tuple(bool exists, uint256 maxSupply, uint256 totalMinted, string uri))",
    "function totalSupply(uint256 id) view returns (uint256)",
    "function uri(uint256 id) view returns (string)",
    "function safeTransferFrom(address from, address to, uint256 id, uint256 amount, bytes data)",
    "function burn(uint256 id, uint256 amount)"
];
const SHOP_ABI = [
    "function getProductIds() view returns (uint256[])",
    "function getProduct(uint256 tokenId) view returns (tuple(bool exists, uint256 priceUsdCents, bool enabled))",
    "function getPrice(uint256 tokenId, uint256 quantity) view returns (uint256)",
    "function buy(uint256 tokenId, uint256 quantity) payable",
    "function paused() view returns (bool)",
    "function treasury() view returns (address)",
    "function paymentToleranceBps() view returns (uint256)",
    "function setProductEnabled(uint256 tokenId, bool enabled)",
    "function pause()", "function unpause()", "function withdraw()",
    "error NotFounder()", "error ProductDisabled(uint256 tokenId)", "error InvalidQuantity()", "error PaymentOutsideTolerance(uint256 requiredAmount, uint256 receivedAmount)", "error EmptyBalance()", "error WithdrawalFailed()", "error EnforcedPause()"
];
const ORACLE_ABI = [
    "function priceFeed() view returns (address)",
    "function getEthPrice() view returns (uint256 price, uint8 decimals, uint256 updatedAt)",
    "function minEthPrice() view returns (uint256)", "function maxEthPrice() view returns (uint256)", "function priceBoundsEnabled() view returns (bool)", "function maxPriceAge() view returns (uint256)",
    "function setPriceBounds(uint256 minPrice, uint256 maxPrice, bool enabled)",
    "error InvalidTimestamp(uint256 updatedAt)", "error UnsupportedDecimals(uint8 decimals)",
    "error NotFounder()", "error StalePrice(uint256 updatedAt, uint256 currentTimestamp)", "error InvalidPrice(int256 price)", "error PriceOutOfRange(uint256 price, uint8 decimals)"
];
export function readProvider(key: NetworkKey) {
    return new JsonRpcProvider(NETWORKS[key].rpcUrl);
}
export function contracts(key: NetworkKey, runner: ContractRunner) {
    const n = NETWORKS[key];
    if (!n.assets || !n.oracle || !n.shop) throw new Error("Missing deployment addresses. Copy the local Ignition deployment JSON first.");
    return { assets: new Contract(n.assets, ASSETS_ABI, runner), oracle: new Contract(n.oracle, ORACLE_ABI, runner), shop: new Contract(n.shop, SHOP_ABI, runner) };
}
export function errorMessage(error: unknown): string {
    if (typeof error === "object" && error !== null) {
        const e = error as { code?: string | number; shortMessage?: string; reason?: string; message?: string };
        if (e.code === 4001 || e.code === "ACTION_REJECTED") return "Transaction or connection rejected.";
        return e.reason || e.shortMessage || e.message || "Unexpected error.";
    }
    return String(error);
}
export function positiveInteger(value: string) {
    if (!/^[0-9]+$/.test(value) || BigInt(value) === 0n) throw new Error("Enter a positive whole number.");
    return BigInt(value);
}
