import { expect } from "chai";
import { describe, it } from "mocha";
import { parseEther } from "ethers";
describe("Environment", function () {
  it("Should correctly convert ETH to wei", function () {
    expect(parseEther("1")).to.equal(1000000000000000000n);
  });
});
