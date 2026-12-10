import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import RaiataAssetsModule from "./RaiataAssets.js";
import { createRaiataOracleModule } from "./RaiataOracle.js";
import { createRaiataShopModule } from "./RaiataShop.js";
const RaiataOracleModule = createRaiataOracleModule(false);
const RaiataShopModule = createRaiataShopModule(RaiataOracleModule);
export default buildModule("RaiataSepoliaModule", (m) => {
  const { assets } = m.useModule(RaiataAssetsModule);
  const { oracle } = m.useModule(RaiataOracleModule);
  const { shop } = m.useModule(RaiataShopModule);
  return { assets, oracle, shop };
});
