import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import RaiataAssetsModule from "./RaiataAssets.js";
import MockPriceFeedModule from "./MockPriceFeed.js";
export function createRaiataOracleModule(useMock: boolean) {
  return buildModule("RaiataOracleModule", (m) => {
    const { assets } = m.useModule(RaiataAssetsModule);
    const feed = useMock
      ? m.useModule(MockPriceFeedModule).feed
      : m.getParameter<string>("priceFeedAddress");
    const maxPriceAge = m.getParameter("maxPriceAge", 3600n);
    const minEthPrice = m.getParameter("minEthPrice", 100n);
    const maxEthPrice = m.getParameter("maxEthPrice", 20000n);
    const priceBoundsEnabled = m.getParameter("priceBoundsEnabled", true);
    const oracle = m.contract("RaiataOracle", [
      feed,
      maxPriceAge,
      assets,
      minEthPrice,
      maxEthPrice,
      priceBoundsEnabled,
    ]);
    return { oracle };
  });
}
export default createRaiataOracleModule(true);
