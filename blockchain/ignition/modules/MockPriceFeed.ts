import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
export default buildModule("MockPriceFeedModule", (m) => {
  const feedDecimals = m.getParameter("feedDecimals", 8);
  const initialPrice = m.getParameter("initialPrice", 250000000000n);
  const feed = m.contract("MockPriceFeed", [feedDecimals, initialPrice]);
  return { feed };
});
