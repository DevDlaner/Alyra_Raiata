import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import RaiataAssetsModule from "./RaiataAssets.js";
import MockPriceFeedModule from "./MockPriceFeed.js";
import RaiataOracleModule from "./RaiataOracle.js";
import RaiataShopModule from "./RaiataShop.js";
export default buildModule("RaiataModule", (m) => {
  const { assets } = m.useModule(RaiataAssetsModule);
  const { feed } = m.useModule(MockPriceFeedModule);
  const { oracle } = m.useModule(RaiataOracleModule);
  const { shop } = m.useModule(RaiataShopModule);
  return { assets, feed, oracle, shop };
});
