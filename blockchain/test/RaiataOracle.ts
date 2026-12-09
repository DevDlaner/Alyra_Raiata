import { expect } from "chai";
import { describe, it } from "mocha";
import { network } from "hardhat";
const { ethers, networkHelpers } = await network.create();
const INITIAL_PRICE = 250000000000n;
const FEED_DECIMALS = 8;
const MAX_PRICE_AGE = 3600n;
const MIN_ETH_PRICE = 100n;
const MAX_ETH_PRICE = 20000n;
describe("RaiataOracle", function () {
  async function deployBaseOracleFixture(enabled: boolean) {
    const [deployer, user, founder] = await ethers.getSigners();
    const assets = await ethers.deployContract("RaiataAssets", [
      deployer.address,
    ]);
    await assets.waitForDeployment();
    await assets.createAsset(0n, 0n, "ipfs://founder");
    await assets.grantRole(await assets.getMinterRole(0n), deployer.address);
    await assets.mint(founder.address, 0n, 1n);
    const feed = await ethers.deployContract("MockPriceFeed", [
      FEED_DECIMALS,
      INITIAL_PRICE,
    ]);
    await feed.waitForDeployment();
    const oracle = await ethers.deployContract("RaiataOracle", [
      await feed.getAddress(),
      MAX_PRICE_AGE,
      await assets.getAddress(),
      MIN_ETH_PRICE,
      MAX_ETH_PRICE,
      enabled,
    ]);
    await oracle.waitForDeployment();
    return { oracle, feed, assets, deployer, user, founder };
  }
  async function deployOracleFixture() {
    return deployBaseOracleFixture(false);
  }
  async function deployProtectedOracleFixture() {
    return deployBaseOracleFixture(true);
  }
  describe("Deployment", function () {
    it("Should deploy with a valid configuration", async function () {
      const { oracle, feed, assets } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      expect(await oracle.priceFeed()).to.equal(await feed.getAddress());
      expect(await oracle.assets()).to.equal(await assets.getAddress());
      expect(await oracle.maxPriceAge()).to.equal(MAX_PRICE_AGE);
      expect(await oracle.minEthPrice()).to.equal(MIN_ETH_PRICE);
      expect(await oracle.maxEthPrice()).to.equal(MAX_ETH_PRICE);
      expect(await oracle.priceBoundsEnabled()).to.equal(false);
      expect(await oracle.FOUNDER_TOKEN_ID()).to.equal(0n);
    });
    it("Should reject an address without price feed contract code", async function () {
      const { oracle, assets, user } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await expect(
        ethers.deployContract("RaiataOracle", [
          user.address,
          MAX_PRICE_AGE,
          await assets.getAddress(),
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          false,
        ]),
      ).to.be.revertedWithCustomError(oracle, "InvalidPriceFeed");
      await expect(
        ethers.deployContract("RaiataOracle", [
          ethers.ZeroAddress,
          MAX_PRICE_AGE,
          await assets.getAddress(),
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          false,
        ]),
      ).to.be.revertedWithCustomError(oracle, "InvalidPriceFeed");
    });
    it("Should reject an address without assets contract code", async function () {
      const { oracle, feed, user } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await expect(
        ethers.deployContract("RaiataOracle", [
          await feed.getAddress(),
          MAX_PRICE_AGE,
          user.address,
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          false,
        ]),
      ).to.be.revertedWithCustomError(oracle, "InvalidAssetsContract");
      await expect(
        ethers.deployContract("RaiataOracle", [
          await feed.getAddress(),
          MAX_PRICE_AGE,
          ethers.ZeroAddress,
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          false,
        ]),
      ).to.be.revertedWithCustomError(oracle, "InvalidAssetsContract");
    });
    it("Should reject a zero maximum price age", async function () {
      const { oracle, feed, assets } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await expect(
        ethers.deployContract("RaiataOracle", [
          await feed.getAddress(),
          0n,
          await assets.getAddress(),
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          false,
        ]),
      ).to.be.revertedWithCustomError(oracle, "InvalidMaxPriceAge");
    });
    it("Should reject invalid price bounds at deployment", async function () {
      const { oracle, feed, assets } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const feedAddress = await feed.getAddress();
      const assetsAddress = await assets.getAddress();
      for (const [minPrice, maxPrice] of [
        [0n, 20000n],
        [100n, 100n],
        [20000n, 100n],
      ] as const) {
        await expect(
          ethers.deployContract("RaiataOracle", [
            feedAddress,
            MAX_PRICE_AGE,
            assetsAddress,
            minPrice,
            maxPrice,
            false,
          ]),
        )
          .to.be.revertedWithCustomError(oracle, "InvalidPriceBounds")
          .withArgs(minPrice, maxPrice);
      }
    });
    it("Should deploy with price bounds protection enabled", async function () {
      const { oracle } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      expect(await oracle.priceBoundsEnabled()).to.equal(true);
    });
  });
  describe("Price validation", function () {
    it("Should return valid price data", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const [, , , timestamp] = await feed.latestRoundData();
      const [price, decimals, updatedAt] = await oracle.getEthPrice();
      expect(price).to.equal(INITIAL_PRICE);
      expect(decimals).to.equal(8n);
      expect(updatedAt).to.equal(timestamp);
    });
    it("Should reject a zero price", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(0n, await networkHelpers.time.latest());
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "InvalidPrice")
        .withArgs(0n);
    });
    it("Should reject a negative price", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(-100n, await networkHelpers.time.latest());
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "InvalidPrice")
        .withArgs(-100n);
    });
    it("Should reject a zero timestamp", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(INITIAL_PRICE, 0n);
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "InvalidTimestamp")
        .withArgs(0n);
    });
    it("Should reject a future timestamp", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const futureTimestamp =
        BigInt(await networkHelpers.time.latest()) + MAX_PRICE_AGE;
      await feed.setPrice(INITIAL_PRICE, futureTimestamp);
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "InvalidTimestamp")
        .withArgs(futureTimestamp);
    });
    it("Should reject an outdated price", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const [, , , timestamp] = await feed.latestRoundData();
      const futureTimestamp = timestamp + MAX_PRICE_AGE + 1n;
      await networkHelpers.time.increaseTo(futureTimestamp);
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "StalePrice")
        .withArgs(timestamp, futureTimestamp);
    });
    it("Should accept a price at the exact freshness limit", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const [, , , timestamp] = await feed.latestRoundData();
      await networkHelpers.time.increaseTo(timestamp + MAX_PRICE_AGE);
      const [price] = await oracle.getEthPrice();
      expect(price).to.equal(INITIAL_PRICE);
    });
    it("Should reject unsupported feed decimals", async function () {
      const { assets } = await networkHelpers.loadFixture(deployOracleFixture);
      const feed = await ethers.deployContract("MockPriceFeed", [
        19,
        INITIAL_PRICE,
      ]);
      await feed.waitForDeployment();
      const oracle = await ethers.deployContract("RaiataOracle", [
        await feed.getAddress(),
        MAX_PRICE_AGE,
        await assets.getAddress(),
        MIN_ETH_PRICE,
        MAX_ETH_PRICE,
        false,
      ]);
      await oracle.waitForDeployment();
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "UnsupportedDecimals")
        .withArgs(19n);
    });
  });
  describe("USD to Wei conversion", function () {
    it("Should convert the Standard edition price", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployOracleFixture);
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
    it("Should convert the Collector edition price", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployOracleFixture);
      expect(await oracle.usdToWei(5000n)).to.equal(ethers.parseEther("0.02"));
    });
    it("Should correctly convert fractional USD prices", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployOracleFixture);
      expect(await oracle.usdToWei(1999n)).to.equal(
        ethers.parseEther("0.007996"),
      );
    });
    it("Should require less ETH when the ETH price increases", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(500000000000n, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.004"));
    });
    it("Should require more ETH when the ETH price decreases", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(125000000000n, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.016"));
    });
    it("Should support price feeds with six decimals", async function () {
      const { assets } = await networkHelpers.loadFixture(deployOracleFixture);
      const feed = await ethers.deployContract("MockPriceFeed", [
        6,
        2500000000n,
      ]);
      await feed.waitForDeployment();
      const oracle = await ethers.deployContract("RaiataOracle", [
        await feed.getAddress(),
        MAX_PRICE_AGE,
        await assets.getAddress(),
        MIN_ETH_PRICE,
        MAX_ETH_PRICE,
        false,
      ]);
      await oracle.waitForDeployment();
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
    it("Should support price feeds with eighteen decimals", async function () {
      const { assets } = await networkHelpers.loadFixture(deployOracleFixture);
      const feed = await ethers.deployContract("MockPriceFeed", [
        18,
        ethers.parseEther("2500"),
      ]);
      await feed.waitForDeployment();
      const oracle = await ethers.deployContract("RaiataOracle", [
        await feed.getAddress(),
        MAX_PRICE_AGE,
        await assets.getAddress(),
        MIN_ETH_PRICE,
        MAX_ETH_PRICE,
        false,
      ]);
      await oracle.waitForDeployment();
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
    it("Should convert zero USD to zero wei", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployOracleFixture);
      expect(await oracle.usdToWei(0n)).to.equal(0n);
    });
    it("Should round fractional wei amounts upwards", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(300000000000n, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(2000n)).to.equal(6666666666666667n);
    });
    it("Should handle large amounts without intermediate overflow", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployOracleFixture);
      const usdCents = 10n ** 55n;
      expect(await oracle.usdToWei(usdCents)).to.equal(4n * 10n ** 67n);
    });
    it("Should reject conversion when the price is outdated", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const [, , , timestamp] = await feed.latestRoundData();
      const futureTimestamp = timestamp + MAX_PRICE_AGE + 1n;
      await networkHelpers.time.increaseTo(futureTimestamp);
      await expect(oracle.usdToWei(2000n))
        .to.be.revertedWithCustomError(oracle, "StalePrice")
        .withArgs(timestamp, futureTimestamp);
    });
    it("Should support price feeds without decimals", async function () {
      const { assets } = await networkHelpers.loadFixture(deployOracleFixture);
      const feed = await ethers.deployContract("MockPriceFeed", [0, 2500n]);
      await feed.waitForDeployment();
      const oracle = await ethers.deployContract("RaiataOracle", [
        await feed.getAddress(),
        MAX_PRICE_AGE,
        await assets.getAddress(),
        MIN_ETH_PRICE,
        MAX_ETH_PRICE,
        false,
      ]);
      await oracle.waitForDeployment();
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
    it("Should return at least one wei for a positive USD amount", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const maxInt256 = 2n ** 255n - 1n;
      await feed.setPrice(maxInt256, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(1n)).to.equal(1n);
    });
    it("Should handle the smallest positive feed price", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(1n, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(1n)).to.equal(10n ** 24n);
    });
    it("Should support the maximum uint256 result", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(10n ** 24n, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(ethers.MaxUint256)).to.equal(
        ethers.MaxUint256,
      );
    });
    it("Should reject a conversion exceeding uint256 capacity", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(1n, await networkHelpers.time.latest());
      await expect(oracle.usdToWei(ethers.MaxUint256)).to.be.revertedWithPanic(
        0x11,
      );
    });
    it("Should reject an overflow caused by rounding upwards", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      const scale = 10n ** 24n;
      const usdCents = ethers.MaxUint256 - ethers.MaxUint256 / scale;
      await feed.setPrice(scale - 1n, await networkHelpers.time.latest());
      await expect(oracle.usdToWei(usdCents)).to.be.revertedWithPanic(0x11);
    });
  });
  describe("Price bounds validation", function () {
    const PRICE_UNIT = 10n ** 8n;
    it("Should accept a price within the configured bounds", async function () {
      const { oracle } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      const [price] = await oracle.getEthPrice();
      expect(price).to.equal(INITIAL_PRICE);
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
    it("Should accept the exact minimum price", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      const minPrice = MIN_ETH_PRICE * PRICE_UNIT;
      await feed.setPrice(minPrice, await networkHelpers.time.latest());
      const [price] = await oracle.getEthPrice();
      expect(price).to.equal(minPrice);
    });
    it("Should accept the exact maximum price", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      const maxPrice = MAX_ETH_PRICE * PRICE_UNIT;
      await feed.setPrice(maxPrice, await networkHelpers.time.latest());
      const [price] = await oracle.getEthPrice();
      expect(price).to.equal(maxPrice);
    });
    it("Should reject a price one unit below the minimum", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      const invalidPrice = MIN_ETH_PRICE * PRICE_UNIT - 1n;
      await feed.setPrice(invalidPrice, await networkHelpers.time.latest());
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "PriceOutOfRange")
        .withArgs(invalidPrice, 8n);
    });
    it("Should reject a price one unit above the maximum", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      const invalidPrice = MAX_ETH_PRICE * PRICE_UNIT + 1n;
      await feed.setPrice(invalidPrice, await networkHelpers.time.latest());
      await expect(oracle.getEthPrice())
        .to.be.revertedWithCustomError(oracle, "PriceOutOfRange")
        .withArgs(invalidPrice, 8n);
    });
    it("Should reject conversion when the price is out of range", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      const invalidPrice = 25000n * PRICE_UNIT;
      await feed.setPrice(invalidPrice, await networkHelpers.time.latest());
      await expect(oracle.usdToWei(2000n))
        .to.be.revertedWithCustomError(oracle, "PriceOutOfRange")
        .withArgs(invalidPrice, 8n);
    });
    it("Should accept out-of-range prices when protection is disabled", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setPrice(50n * PRICE_UNIT, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.4"));
      await feed.setPrice(
        50000n * PRICE_UNIT,
        await networkHelpers.time.latest(),
      );
      expect(await oracle.usdToWei(2000n)).to.equal(
        ethers.parseEther("0.0004"),
      );
    });
  });
  describe("Founder administration", function () {
    it("Should allow a Founder to update price bounds", async function () {
      const { oracle, founder } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await expect(oracle.connect(founder).setPriceBounds(50n, 50000n, true))
        .to.emit(oracle, "PriceBoundsUpdated")
        .withArgs(MIN_ETH_PRICE, MAX_ETH_PRICE, true, 50n, 50000n, true);
      expect(await oracle.minEthPrice()).to.equal(50n);
      expect(await oracle.maxEthPrice()).to.equal(50000n);
      expect(await oracle.priceBoundsEnabled()).to.equal(true);
    });
    it("Should reject price bounds updates from a regular user", async function () {
      const { oracle, user } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await expect(
        oracle.connect(user).setPriceBounds(50n, 50000n, true),
      ).to.be.revertedWithCustomError(oracle, "NotFounder");
    });
    it("Should reject price bounds updates from the deployer without a Founder token", async function () {
      const { oracle, deployer } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await expect(
        oracle.connect(deployer).setPriceBounds(50n, 50000n, true),
      ).to.be.revertedWithCustomError(oracle, "NotFounder");
    });
    it("Should reject price bounds updates from a Standard holder", async function () {
      const { oracle, assets, deployer, user } =
        await networkHelpers.loadFixture(deployProtectedOracleFixture);
      await assets.createAsset(1n, 0n, "ipfs://standard");
      await assets.grantRole(await assets.getMinterRole(1n), deployer.address);
      await assets.mint(user.address, 1n, 1n);
      await expect(
        oracle.connect(user).setPriceBounds(50n, 50000n, true),
      ).to.be.revertedWithCustomError(oracle, "NotFounder");
    });
    it("Should reject invalid price bounds even when protection is disabled", async function () {
      const { oracle, founder } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      for (const [minPrice, maxPrice] of [
        [0n, 20000n],
        [100n, 100n],
        [20000n, 100n],
      ] as const) {
        await expect(
          oracle.connect(founder).setPriceBounds(minPrice, maxPrice, false),
        )
          .to.be.revertedWithCustomError(oracle, "InvalidPriceBounds")
          .withArgs(minPrice, maxPrice);
      }
      expect(await oracle.minEthPrice()).to.equal(MIN_ETH_PRICE);
      expect(await oracle.maxEthPrice()).to.equal(MAX_ETH_PRICE);
      expect(await oracle.priceBoundsEnabled()).to.equal(true);
    });
    it("Should allow a Founder to disable and re-enable protection", async function () {
      const { oracle, founder, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await feed.setPrice(2500000000000n, await networkHelpers.time.latest());
      await expect(oracle.usdToWei(2000n)).to.be.revertedWithCustomError(
        oracle,
        "PriceOutOfRange",
      );
      await expect(
        oracle
          .connect(founder)
          .setPriceBounds(MIN_ETH_PRICE, MAX_ETH_PRICE, false),
      )
        .to.emit(oracle, "PriceBoundsUpdated")
        .withArgs(
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          true,
          MIN_ETH_PRICE,
          MAX_ETH_PRICE,
          false,
        );
      expect(await oracle.priceBoundsEnabled()).to.equal(false);
      expect(await oracle.usdToWei(2000n)).to.equal(
        ethers.parseEther("0.0008"),
      );
      await oracle
        .connect(founder)
        .setPriceBounds(MIN_ETH_PRICE, MAX_ETH_PRICE, true);
      expect(await oracle.priceBoundsEnabled()).to.equal(true);
      await expect(oracle.usdToWei(2000n)).to.be.revertedWithCustomError(
        oracle,
        "PriceOutOfRange",
      );
    });
    it("Should apply updated price bounds immediately", async function () {
      const { oracle, founder } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await oracle.connect(founder).setPriceBounds(100n, 2000n, true);
      await expect(oracle.getEthPrice()).to.be.revertedWithCustomError(
        oracle,
        "PriceOutOfRange",
      );
      await oracle.connect(founder).setPriceBounds(100n, 3000n, true);
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
    it("Should transfer administration rights with the Founder token", async function () {
      const { oracle, assets, founder, user } =
        await networkHelpers.loadFixture(deployProtectedOracleFixture);
      await assets
        .connect(founder)
        .safeTransferFrom(founder.address, user.address, 0n, 1n, "0x");
      await expect(
        oracle.connect(founder).setPriceBounds(50n, 50000n, true),
      ).to.be.revertedWithCustomError(oracle, "NotFounder");
      await oracle.connect(user).setPriceBounds(50n, 50000n, true);
      expect(await oracle.maxEthPrice()).to.equal(50000n);
    });
    it("Should revoke administration rights when the Founder token is burned", async function () {
      const { oracle, assets, founder } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await assets.connect(founder).burn(0n, 1n);
      await expect(
        oracle.connect(founder).setPriceBounds(50n, 50000n, true),
      ).to.be.revertedWithCustomError(oracle, "NotFounder");
    });
    it("Should allow multiple Founders to manage price bounds independently", async function () {
      const { oracle, assets, founder, user } =
        await networkHelpers.loadFixture(deployProtectedOracleFixture);
      await assets.mint(user.address, 0n, 1n);
      await oracle.connect(founder).setPriceBounds(50n, 50000n, true);
      await oracle.connect(user).setPriceBounds(200n, 30000n, true);
      expect(await oracle.minEthPrice()).to.equal(200n);
      expect(await oracle.maxEthPrice()).to.equal(30000n);
    });
    it("Should handle extremely large configured bounds without overflow", async function () {
      const { oracle, founder } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await oracle.connect(founder).setPriceBounds(1n, ethers.MaxUint256, true);
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
  });
  describe("Oracle availability", function () {
    it("Should reject price requests when the feed is unavailable", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await feed.setUnavailable(true);
      await expect(oracle.getEthPrice()).to.be.revertedWithCustomError(
        feed,
        "FeedUnavailable",
      );
    });
    it("Should reject conversions even with price bounds disabled when the feed is unavailable", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployOracleFixture,
      );
      await feed.setUnavailable(true);
      await expect(oracle.usdToWei(2000n)).to.be.revertedWithCustomError(
        feed,
        "FeedUnavailable",
      );
    });
    it("Should resume conversions when the feed becomes available again", async function () {
      const { oracle, feed } = await networkHelpers.loadFixture(
        deployProtectedOracleFixture,
      );
      await feed.setUnavailable(true);
      await expect(oracle.usdToWei(2000n)).to.be.revertedWithCustomError(
        feed,
        "FeedUnavailable",
      );
      await feed.setUnavailable(false);
      await feed.setPrice(INITIAL_PRICE, await networkHelpers.time.latest());
      expect(await oracle.usdToWei(2000n)).to.equal(ethers.parseEther("0.008"));
    });
  });
  describe("Mock price feed", function () {
    it("Should return current simulated data for a historical round request", async function () {
      const { feed } = await networkHelpers.loadFixture(deployOracleFixture);
      const timestamp = BigInt(await networkHelpers.time.latest());
      const newPrice = 300000000000n;
      await feed.setPrice(newPrice, timestamp);
      const result = await feed.getRoundData(1n);
      expect(Array.from(result)).to.deep.equal([
        1n,
        newPrice,
        timestamp,
        timestamp,
        2n,
      ]);
    });
  });
});
