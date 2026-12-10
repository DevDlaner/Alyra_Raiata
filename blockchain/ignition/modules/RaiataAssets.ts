import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
export default buildModule("RaiataAssetsModule", (m) => {
  const deployer = m.getAccount(0);
  const founderAddress = m.getParameter("founderAddress");
  const founderURI = m.getParameter("founderURI", "ipfs://founder");
  const standardURI = m.getParameter("standardURI", "ipfs://standard");
  const collectorURI = m.getParameter("collectorURI", "ipfs://collector");
  const collectorMaxSupply = m.getParameter("collectorMaxSupply", 100n);
  const assets = m.contract("RaiataAssets", [deployer]);
  const createFounder = m.call(assets, "createAsset", [0n, 0n, founderURI], {
    id: "CreateFounder",
  });
  m.call(assets, "createAsset", [1n, 0n, standardURI], {
    id: "CreateStandard",
  });
  m.call(assets, "createAsset", [2n, collectorMaxSupply, collectorURI], {
    id: "CreateCollector",
  });
  const founderMinterRole = m.staticCall(assets, "getMinterRole", [0n], 0);
  const grantFounderMinter = m.call(
    assets,
    "grantRole",
    [founderMinterRole, deployer],
    {
      id: "GrantFounderMinter",
      after: [createFounder],
    },
  );
  m.call(assets, "mint", [founderAddress, 0n, 1n], {
    id: "MintFounder",
    after: [grantFounderMinter],
  });
  return { assets };
});
