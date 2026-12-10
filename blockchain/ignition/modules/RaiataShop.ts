import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import RaiataAssetsModule from "./RaiataAssets.js";
import RaiataOracleModule, {
  createRaiataOracleModule,
} from "./RaiataOracle.js";
export function createRaiataShopModule(
  oracleModule: ReturnType<typeof createRaiataOracleModule>,
) {
  return buildModule("RaiataShopModule", (m) => {
    const { assets } = m.useModule(RaiataAssetsModule);
    const { oracle } = m.useModule(oracleModule);
    const treasuryAddress = m.getParameter("treasuryAddress");
    const paymentToleranceBps = m.getParameter("paymentToleranceBps", 100n);
    const standardPrice = m.getParameter("standardPrice", 2000n);
    const collectorPrice = m.getParameter("collectorPrice", 5000n);
    const standardEnabled = m.getParameter("standardEnabled", true);
    const collectorEnabled = m.getParameter("collectorEnabled", true);
    const shop = m.contract(
      "RaiataShop",
      [
        assets,
        oracle,
        treasuryAddress,
        paymentToleranceBps,
        [
          [1n, standardPrice, standardEnabled],
          [2n, collectorPrice, collectorEnabled],
        ],
      ],
      {
        after: [RaiataAssetsModule],
      },
    );
    const standardMinterRole = m.staticCall(assets, "getMinterRole", [1n], 0, {
      id: "GetStandardMinterRole",
    });
    const collectorMinterRole = m.staticCall(assets, "getMinterRole", [2n], 0, {
      id: "GetCollectorMinterRole",
    });
    m.call(assets, "grantRole", [standardMinterRole, shop], {
      id: "GrantStandardMinter",
    });
    m.call(assets, "grantRole", [collectorMinterRole, shop], {
      id: "GrantCollectorMinter",
    });
    return { shop };
  });
}
export default createRaiataShopModule(RaiataOracleModule);
