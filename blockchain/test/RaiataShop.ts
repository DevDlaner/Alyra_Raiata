import { expect } from "chai";
import { describe, it } from "mocha";
import { network } from "hardhat";
const { ethers, networkHelpers } = await network.create();
const INITIAL_PRICE = 250000000000n;
const FEED_DECIMALS = 8;
const MAX_PRICE_AGE = 3600n;
const MIN_ETH_PRICE = 100n;
const MAX_ETH_PRICE = 20000n;
const PAYMENT_TOLERANCE = 100n;
const FOUNDER_ID = 0n;
const STANDARD_ID = 1n;
const COLLECTOR_ID = 2n;
const STANDARD_PRICE = 2000n;
const COLLECTOR_PRICE = 5000n;
const COLLECTOR_MAX_SUPPLY = 100n;
const INITIAL_PRODUCTS = [
  { tokenId: STANDARD_ID, priceUsdCents: STANDARD_PRICE, enabled: true },
  { tokenId: COLLECTOR_ID, priceUsdCents: COLLECTOR_PRICE, enabled: true },
];
describe("RaiataShop", function () {
  async function deployShopFixture() {
    const [deployer, founder, buyer, treasury, user] =
      await ethers.getSigners();
    const assets = await ethers.deployContract("RaiataAssets", [
      deployer.address,
    ]);
    await assets.waitForDeployment();
    await assets.createAsset(FOUNDER_ID, 0n, "ipfs://founder");
    await assets.createAsset(STANDARD_ID, 0n, "ipfs://standard");
    await assets.createAsset(
      COLLECTOR_ID,
      COLLECTOR_MAX_SUPPLY,
      "ipfs://collector",
    );
    await assets.grantRole(
      await assets.getMinterRole(FOUNDER_ID),
      deployer.address,
    );
    await assets.mint(founder.address, FOUNDER_ID, 1n);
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
      true,
    ]);
    await oracle.waitForDeployment();
    const shop = await ethers.deployContract("RaiataShop", [
      await assets.getAddress(),
      await oracle.getAddress(),
      treasury.address,
      PAYMENT_TOLERANCE,
      INITIAL_PRODUCTS,
    ]);
    await shop.waitForDeployment();
    await assets.grantRole(
      await assets.getMinterRole(STANDARD_ID),
      await shop.getAddress(),
    );
    await assets.grantRole(
      await assets.getMinterRole(COLLECTOR_ID),
      await shop.getAddress(),
    );
    return {
      assets,
      feed,
      oracle,
      shop,
      deployer,
      founder,
      buyer,
      treasury,
      user,
    };
  }
  describe("Deployment", function () {
    it("Should deploy with a valid configuration", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      expect(await shop.assets()).to.equal(await assets.getAddress());
      expect(await shop.oracle()).to.equal(await oracle.getAddress());
      expect(await shop.treasury()).to.equal(treasury.address);
      expect(await shop.paymentToleranceBps()).to.equal(PAYMENT_TOLERANCE);
      expect(await shop.paused()).to.equal(false);
    });
    it("Should support a catalog without a Collector edition", async function () {
      const { assets, oracle, treasury } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const shop = await ethers.deployContract("RaiataShop", [
        await assets.getAddress(),
        await oracle.getAddress(),
        treasury.address,
        PAYMENT_TOLERANCE,
        [INITIAL_PRODUCTS[0]],
      ]);
      await shop.waitForDeployment();
      expect(Array.from(await shop.getProductIds())).to.deep.equal([
        STANDARD_ID,
      ]);
      await expect(shop.getProduct(COLLECTOR_ID))
        .to.be.revertedWithCustomError(shop, "ProductNotFound")
        .withArgs(COLLECTOR_ID);
    });
    it("Should reject an empty catalog", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          [],
        ]),
      ).to.be.revertedWithCustomError(shop, "EmptyCatalog");
    });
    it("Should reject Founder tokens in the commercial catalog", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const products = [
        { tokenId: FOUNDER_ID, priceUsdCents: 100n, enabled: true },
      ];
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          products,
        ]),
      ).to.be.revertedWithCustomError(shop, "FounderNotForSale");
    });
    it("Should reject products associated with nonexistent assets", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const products = [{ tokenId: 99n, priceUsdCents: 100n, enabled: true }];
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          products,
        ]),
      )
        .to.be.revertedWithCustomError(shop, "AssetNotFound")
        .withArgs(99n);
    });
    it("Should reject duplicate products", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const products = [INITIAL_PRODUCTS[0], INITIAL_PRODUCTS[0]];
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          products,
        ]),
      )
        .to.be.revertedWithCustomError(shop, "ProductAlreadyExists")
        .withArgs(STANDARD_ID);
    });
    it("Should reject products with a zero price", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const products = [
        { tokenId: STANDARD_ID, priceUsdCents: 0n, enabled: true },
      ];
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          products,
        ]),
      ).to.be.revertedWithCustomError(shop, "InvalidPrice");
    });
    it("Should reject a payment tolerance above five percent", async function () {
      const { assets, oracle, shop, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          501n,
          INITIAL_PRODUCTS,
        ]),
      ).to.be.revertedWithCustomError(shop, "InvalidPaymentTolerance");
    });
  });
  describe("Catalog", function () {
    it("Should return the configured commercial products", async function () {
      const { shop } = await networkHelpers.loadFixture(deployShopFixture);
      expect(Array.from(await shop.getProductIds())).to.deep.equal([
        STANDARD_ID,
        COLLECTOR_ID,
      ]);
      const standard = await shop.getProduct(STANDARD_ID);
      expect(standard.exists).to.equal(true);
      expect(standard.priceUsdCents).to.equal(STANDARD_PRICE);
      expect(standard.enabled).to.equal(true);
      const collector = await shop.getProduct(COLLECTOR_ID);
      expect(collector.exists).to.equal(true);
      expect(collector.priceUsdCents).to.equal(COLLECTOR_PRICE);
      expect(collector.enabled).to.equal(true);
    });
    it("Should calculate the correct price for multiple licenses", async function () {
      const { shop } = await networkHelpers.loadFixture(deployShopFixture);
      expect(await shop.getPrice(STANDARD_ID, 1n)).to.equal(
        ethers.parseEther("0.008"),
      );
      expect(await shop.getPrice(STANDARD_ID, 5n)).to.equal(
        ethers.parseEther("0.04"),
      );
      expect(await shop.getPrice(COLLECTOR_ID, 1n)).to.equal(
        ethers.parseEther("0.02"),
      );
      expect(await shop.getPrice(COLLECTOR_ID, 5n)).to.equal(
        ethers.parseEther("0.1"),
      );
    });
  });
  describe("Purchase", function () {
    it("Should allow a user to purchase a Standard license", async function () {
      const { assets, shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const price = ethers.parseEther("0.008");
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price }))
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, price, price);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(1n);
      expect(await assets["totalSupply(uint256)"](STANDARD_ID)).to.equal(1n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price);
    });
    it("Should allow a user to purchase multiple Collector licenses", async function () {
      const { assets, shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quantity = 5n;
      const price = ethers.parseEther("0.1");
      await expect(
        shop.connect(buyer).buy(COLLECTOR_ID, quantity, { value: price }),
      )
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, COLLECTOR_ID, quantity, price, price);
      expect(await assets.balanceOf(buyer.address, COLLECTOR_ID)).to.equal(
        quantity,
      );
      expect(await assets["totalSupply(uint256)"](COLLECTOR_ID)).to.equal(
        quantity,
      );
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price);
      const asset = await assets.getAsset(COLLECTOR_ID);
      expect(asset.totalMinted).to.equal(quantity);
    });
  });
  describe("Deployment security", function () {
    it("Should reject an invalid assets contract address", async function () {
      const { shop, oracle, treasury, user } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        ethers.deployContract("RaiataShop", [
          user.address,
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          INITIAL_PRODUCTS,
        ]),
      ).to.be.revertedWithCustomError(shop, "InvalidAssetsContract");
    });
    it("Should reject an invalid oracle contract address", async function () {
      const { shop, assets, treasury, user } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          user.address,
          treasury.address,
          PAYMENT_TOLERANCE,
          INITIAL_PRODUCTS,
        ]),
      ).to.be.revertedWithCustomError(shop, "InvalidOracleContract");
    });
    it("Should reject an oracle associated with another assets contract", async function () {
      const { shop, oracle, treasury, deployer } =
        await networkHelpers.loadFixture(deployShopFixture);
      const otherAssets = await ethers.deployContract("RaiataAssets", [
        deployer.address,
      ]);
      await otherAssets.waitForDeployment();
      await expect(
        ethers.deployContract("RaiataShop", [
          await otherAssets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          PAYMENT_TOLERANCE,
          INITIAL_PRODUCTS,
        ]),
      ).to.be.revertedWithCustomError(shop, "OracleAssetsMismatch");
    });
    it("Should reject a zero treasury address", async function () {
      const { shop, assets, oracle } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          ethers.ZeroAddress,
          PAYMENT_TOLERANCE,
          INITIAL_PRODUCTS,
        ]),
      ).to.be.revertedWithCustomError(shop, "InvalidTreasury");
    });
    it("Should reject its own address as treasury", async function () {
      const { shop, assets, oracle, deployer } =
        await networkHelpers.loadFixture(deployShopFixture);
      const nonce = await ethers.provider.getTransactionCount(deployer.address);
      const predictedAddress = ethers.getCreateAddress({
        from: deployer.address,
        nonce,
      });
      await expect(
        ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          predictedAddress,
          PAYMENT_TOLERANCE,
          INITIAL_PRODUCTS,
        ]),
      ).to.be.revertedWithCustomError(shop, "InvalidTreasury");
    });
    it("Should accept the minimum and maximum payment tolerance configurations", async function () {
      const { assets, oracle, treasury } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      for (const tolerance of [0n, 500n]) {
        const shop = await ethers.deployContract("RaiataShop", [
          await assets.getAddress(),
          await oracle.getAddress(),
          treasury.address,
          tolerance,
          INITIAL_PRODUCTS,
        ]);
        await shop.waitForDeployment();
        expect(await shop.paymentToleranceBps()).to.equal(tolerance);
      }
    });
  });
  describe("Purchase validation", function () {
    it("Should reject a price request for an unknown product", async function () {
      const { shop } = await networkHelpers.loadFixture(deployShopFixture);
      await expect(shop.getPrice(99n, 1n))
        .to.be.revertedWithCustomError(shop, "ProductNotFound")
        .withArgs(99n);
    });
    it("Should reject purchases of unknown products", async function () {
      const { shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(shop.connect(buyer).buy(99n, 1n))
        .to.be.revertedWithCustomError(shop, "ProductNotFound")
        .withArgs(99n);
    });
    it("Should reject direct attempts to purchase Founder tokens", async function () {
      const { shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(shop.connect(buyer).buy(FOUNDER_ID, 1n))
        .to.be.revertedWithCustomError(shop, "ProductNotFound")
        .withArgs(FOUNDER_ID);
    });
    it("Should reject price requests with a zero quantity", async function () {
      const { shop } = await networkHelpers.loadFixture(deployShopFixture);
      await expect(
        shop.getPrice(STANDARD_ID, 0n),
      ).to.be.revertedWithCustomError(shop, "InvalidQuantity");
    });
    it("Should reject purchases with a zero quantity", async function () {
      const { shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, 0n),
      ).to.be.revertedWithCustomError(shop, "InvalidQuantity");
    });
    it("Should reject quantities causing a USD price overflow", async function () {
      const { shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quantity = ethers.MaxUint256 / STANDARD_PRICE + 1n;
      await expect(
        shop.getPrice(STANDARD_ID, quantity),
      ).to.be.revertedWithCustomError(shop, "PriceOverflow");
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, quantity),
      ).to.be.revertedWithCustomError(shop, "PriceOverflow");
    });
    it("Should reject purchases without payment", async function () {
      const { shop, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(price, 0n);
    });
    it("Should convert the total USD amount before rounding", async function () {
      const { shop, feed } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await feed.setPrice(300000000000n, await networkHelpers.time.latest());
      const unitPrice = await shop.getPrice(STANDARD_ID, 1n);
      const totalPrice = await shop.getPrice(STANDARD_ID, 3n);
      expect(unitPrice).to.equal(6666666666666667n);
      expect(totalPrice).to.equal(ethers.parseEther("0.02"));
      expect(unitPrice * 3n - totalPrice).to.equal(1n);
    });
  });
  describe("Payment tolerance", function () {
    const REQUIRED_PRICE = 8000000000000000n;
    const TOLERANCE = 80000000000000n;
    it("Should accept a payment at the exact lower tolerance limit", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const payment = REQUIRED_PRICE - TOLERANCE;
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: payment }))
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, REQUIRED_PRICE, payment);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(1n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(payment);
    });
    it("Should accept a payment at the exact upper tolerance limit", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const payment = REQUIRED_PRICE + TOLERANCE;
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: payment }))
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, REQUIRED_PRICE, payment);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(1n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(payment);
    });
    it("Should reject a payment one wei below the lower tolerance limit", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const payment = REQUIRED_PRICE - TOLERANCE - 1n;
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: payment }))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(REQUIRED_PRICE, payment);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
    });
    it("Should reject a payment one wei above the upper tolerance limit", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const payment = REQUIRED_PRICE + TOLERANCE + 1n;
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: payment }))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(REQUIRED_PRICE, payment);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
    });
    it("Should accept a previously quoted price after a small ETH price increase", async function () {
      const { shop, feed, buyer, assets } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quotedPrice = await shop.getPrice(STANDARD_ID, 1n);
      await feed.setPrice(251000000000n, await networkHelpers.time.latest());
      const currentPrice = await shop.getPrice(STANDARD_ID, 1n);
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, 1n, { value: quotedPrice }),
      )
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, currentPrice, quotedPrice);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(1n);
    });
    it("Should reject a previously quoted price after a large ETH price increase", async function () {
      const { shop, feed, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quotedPrice = await shop.getPrice(STANDARD_ID, 1n);
      await feed.setPrice(260000000000n, await networkHelpers.time.latest());
      const currentPrice = await shop.getPrice(STANDARD_ID, 1n);
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, 1n, { value: quotedPrice }),
      )
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(currentPrice, quotedPrice);
    });
    it("Should accept a previously quoted price after a small ETH price decrease", async function () {
      const { shop, feed, buyer, assets } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quotedPrice = await shop.getPrice(STANDARD_ID, 1n);
      await feed.setPrice(249000000000n, await networkHelpers.time.latest());
      const currentPrice = await shop.getPrice(STANDARD_ID, 1n);
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, 1n, { value: quotedPrice }),
      )
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, currentPrice, quotedPrice);
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(1n);
    });
    it("Should reject a previously quoted price after a large ETH price decrease", async function () {
      const { shop, feed, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quotedPrice = await shop.getPrice(STANDARD_ID, 1n);
      await feed.setPrice(240000000000n, await networkHelpers.time.latest());
      const currentPrice = await shop.getPrice(STANDARD_ID, 1n);
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, 1n, { value: quotedPrice }),
      )
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(currentPrice, quotedPrice);
    });
  });
  describe("Payment tolerance edge cases", function () {
    it("Should require an exact payment when the tolerance rounds down to zero", async function () {
      const { shop, oracle, feed, founder, buyer } =
        await networkHelpers.loadFixture(deployShopFixture);
      await oracle
        .connect(founder)
        .setPriceBounds(MIN_ETH_PRICE, MAX_ETH_PRICE, false);
      await feed.setPrice(
        2000000000000000000000000000n,
        await networkHelpers.time.latest(),
      );
      expect(await shop.getPrice(STANDARD_ID, 1n)).to.equal(1n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 0n }))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(1n, 0n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 2n }))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(1n, 2n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 1n }))
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, 1n, 1n);
    });
    it("Should round the allowed payment tolerance downwards", async function () {
      const { shop, oracle, feed, founder, buyer } =
        await networkHelpers.loadFixture(deployShopFixture);
      await oracle
        .connect(founder)
        .setPriceBounds(MIN_ETH_PRICE, MAX_ETH_PRICE, false);
      await feed.setPrice(
        16000000000000000000000000n,
        await networkHelpers.time.latest(),
      );
      expect(await shop.getPrice(STANDARD_ID, 1n)).to.equal(125n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 123n }))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(125n, 123n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 127n }))
        .to.be.revertedWithCustomError(shop, "PaymentOutsideTolerance")
        .withArgs(125n, 127n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 124n }))
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, 125n, 124n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: 126n }))
        .to.emit(shop, "Purchase")
        .withArgs(buyer.address, STANDARD_ID, 1n, 125n, 126n);
    });
  });
  describe("Supply management", function () {
    it("Should allow purchases up to the exact Collector supply limit", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const price = await shop.getPrice(COLLECTOR_ID, COLLECTOR_MAX_SUPPLY);
      await shop
        .connect(buyer)
        .buy(COLLECTOR_ID, COLLECTOR_MAX_SUPPLY, { value: price });
      expect(await assets.balanceOf(buyer.address, COLLECTOR_ID)).to.equal(
        COLLECTOR_MAX_SUPPLY,
      );
      expect(await assets["totalSupply(uint256)"](COLLECTOR_ID)).to.equal(
        COLLECTOR_MAX_SUPPLY,
      );
      const asset = await assets.getAsset(COLLECTOR_ID);
      expect(asset.totalMinted).to.equal(COLLECTOR_MAX_SUPPLY);
    });
    it("Should reject purchases exceeding the remaining Collector supply", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const quantity = COLLECTOR_MAX_SUPPLY + 1n;
      const price = await shop.getPrice(COLLECTOR_ID, quantity);
      await expect(
        shop.connect(buyer).buy(COLLECTOR_ID, quantity, { value: price }),
      )
        .to.be.revertedWithCustomError(assets, "MaxSupplyExceeded")
        .withArgs(COLLECTOR_ID, quantity, COLLECTOR_MAX_SUPPLY);
      expect(await assets.balanceOf(buyer.address, COLLECTOR_ID)).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
    });
    it("Should reject further purchases after the Collector edition is sold out", async function () {
      const { shop, assets, buyer, user } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const totalPrice = await shop.getPrice(
        COLLECTOR_ID,
        COLLECTOR_MAX_SUPPLY,
      );
      await shop
        .connect(buyer)
        .buy(COLLECTOR_ID, COLLECTOR_MAX_SUPPLY, { value: totalPrice });
      const unitPrice = await shop.getPrice(COLLECTOR_ID, 1n);
      await expect(
        shop.connect(user).buy(COLLECTOR_ID, 1n, { value: unitPrice }),
      )
        .to.be.revertedWithCustomError(assets, "MaxSupplyExceeded")
        .withArgs(COLLECTOR_ID, 1n, 0n);
      expect(await assets.balanceOf(user.address, COLLECTOR_ID)).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(totalPrice);
    });
    it("Should not restore Collector minting capacity after a token is burned", async function () {
      const { shop, assets, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const price = await shop.getPrice(COLLECTOR_ID, COLLECTOR_MAX_SUPPLY);
      await shop
        .connect(buyer)
        .buy(COLLECTOR_ID, COLLECTOR_MAX_SUPPLY, { value: price });
      await assets.connect(buyer).burn(COLLECTOR_ID, 1n);
      expect(await assets["totalSupply(uint256)"](COLLECTOR_ID)).to.equal(
        COLLECTOR_MAX_SUPPLY - 1n,
      );
      const asset = await assets.getAsset(COLLECTOR_ID);
      expect(asset.totalMinted).to.equal(COLLECTOR_MAX_SUPPLY);
      const unitPrice = await shop.getPrice(COLLECTOR_ID, 1n);
      await expect(
        shop.connect(buyer).buy(COLLECTOR_ID, 1n, { value: unitPrice }),
      )
        .to.be.revertedWithCustomError(assets, "MaxSupplyExceeded")
        .withArgs(COLLECTOR_ID, 1n, 0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price);
    });
  });
  describe("Founder administration", function () {
    it("Should allow a Founder to disable and re-enable a product", async function () {
      const { shop, assets, founder, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const price = await shop.getPrice(COLLECTOR_ID, 1n);
      await expect(shop.connect(founder).setProductEnabled(COLLECTOR_ID, false))
        .to.emit(shop, "ProductEnabledUpdated")
        .withArgs(COLLECTOR_ID, false);
      expect((await shop.getProduct(COLLECTOR_ID)).enabled).to.equal(false);
      expect((await shop.getProduct(STANDARD_ID)).enabled).to.equal(true);
      await expect(shop.connect(buyer).buy(COLLECTOR_ID, 1n, { value: price }))
        .to.be.revertedWithCustomError(shop, "ProductDisabled")
        .withArgs(COLLECTOR_ID);
      expect(await assets.balanceOf(buyer.address, COLLECTOR_ID)).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
      await expect(shop.connect(founder).setProductEnabled(COLLECTOR_ID, true))
        .to.emit(shop, "ProductEnabledUpdated")
        .withArgs(COLLECTOR_ID, true);
      await shop.connect(buyer).buy(COLLECTOR_ID, 1n, { value: price });
      expect(await assets.balanceOf(buyer.address, COLLECTOR_ID)).to.equal(1n);
    });
    it("Should reject product configuration updates from non-Founders", async function () {
      const { shop, deployer, user } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        shop.connect(user).setProductEnabled(COLLECTOR_ID, false),
      ).to.be.revertedWithCustomError(shop, "NotFounder");
      await expect(
        shop.connect(deployer).setProductEnabled(COLLECTOR_ID, false),
      ).to.be.revertedWithCustomError(shop, "NotFounder");
      expect((await shop.getProduct(COLLECTOR_ID)).enabled).to.equal(true);
    });
    it("Should reject configuration updates for unknown products", async function () {
      const { shop, founder } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(shop.connect(founder).setProductEnabled(99n, false))
        .to.be.revertedWithCustomError(shop, "ProductNotFound")
        .withArgs(99n);
    });
    it("Should support products disabled at deployment", async function () {
      const { assets, oracle, treasury, buyer } =
        await networkHelpers.loadFixture(deployShopFixture);
      const products = [
        { tokenId: STANDARD_ID, priceUsdCents: STANDARD_PRICE, enabled: false },
      ];
      const shop = await ethers.deployContract("RaiataShop", [
        await assets.getAddress(),
        await oracle.getAddress(),
        treasury.address,
        PAYMENT_TOLERANCE,
        products,
      ]);
      await shop.waitForDeployment();
      expect((await shop.getProduct(STANDARD_ID)).enabled).to.equal(false);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await expect(shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price }))
        .to.be.revertedWithCustomError(shop, "ProductDisabled")
        .withArgs(STANDARD_ID);
    });
    it("Should transfer administration rights with the Founder token", async function () {
      const { shop, assets, founder, user } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await assets
        .connect(founder)
        .safeTransferFrom(founder.address, user.address, FOUNDER_ID, 1n, "0x");
      await expect(
        shop.connect(founder).setProductEnabled(COLLECTOR_ID, false),
      ).to.be.revertedWithCustomError(shop, "NotFounder");
      await shop.connect(user).setProductEnabled(COLLECTOR_ID, false);
      expect((await shop.getProduct(COLLECTOR_ID)).enabled).to.equal(false);
    });
    it("Should revoke administration rights when the Founder token is burned", async function () {
      const { shop, assets, founder } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await assets.connect(founder).burn(FOUNDER_ID, 1n);
      await expect(
        shop.connect(founder).setProductEnabled(COLLECTOR_ID, false),
      ).to.be.revertedWithCustomError(shop, "NotFounder");
      await expect(shop.connect(founder).pause()).to.be.revertedWithCustomError(
        shop,
        "NotFounder",
      );
    });
  });
  describe("Emergency pause", function () {
    it("Should allow a Founder to pause and resume purchases", async function () {
      const { shop, assets, founder, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await expect(shop.connect(founder).pause())
        .to.emit(shop, "Paused")
        .withArgs(founder.address);
      expect(await shop.paused()).to.equal(true);
      await expect(
        shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price }),
      ).to.be.revertedWithCustomError(shop, "EnforcedPause");
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
      await expect(shop.connect(founder).unpause())
        .to.emit(shop, "Unpaused")
        .withArgs(founder.address);
      expect(await shop.paused()).to.equal(false);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(1n);
    });
    it("Should reject pause and resume requests from non-Founders", async function () {
      const { shop, founder, deployer, user } =
        await networkHelpers.loadFixture(deployShopFixture);
      await expect(shop.connect(user).pause()).to.be.revertedWithCustomError(
        shop,
        "NotFounder",
      );
      await expect(
        shop.connect(deployer).pause(),
      ).to.be.revertedWithCustomError(shop, "NotFounder");
      await shop.connect(founder).pause();
      await expect(shop.connect(user).unpause()).to.be.revertedWithCustomError(
        shop,
        "NotFounder",
      );
      await expect(
        shop.connect(deployer).unpause(),
      ).to.be.revertedWithCustomError(shop, "NotFounder");
      expect(await shop.paused()).to.equal(true);
    });
    it("Should reject redundant pause and resume requests", async function () {
      const { shop, founder } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        shop.connect(founder).unpause(),
      ).to.be.revertedWithCustomError(shop, "ExpectedPause");
      await shop.connect(founder).pause();
      await expect(shop.connect(founder).pause()).to.be.revertedWithCustomError(
        shop,
        "EnforcedPause",
      );
    });
    it("Should preserve individual product status after a global pause", async function () {
      const { shop, founder, buyer } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await shop.connect(founder).setProductEnabled(COLLECTOR_ID, false);
      await shop.connect(founder).pause();
      await shop.connect(founder).unpause();
      expect((await shop.getProduct(COLLECTOR_ID)).enabled).to.equal(false);
      expect((await shop.getProduct(STANDARD_ID)).enabled).to.equal(true);
      const price = await shop.getPrice(COLLECTOR_ID, 1n);
      await expect(shop.connect(buyer).buy(COLLECTOR_ID, 1n, { value: price }))
        .to.be.revertedWithCustomError(shop, "ProductDisabled")
        .withArgs(COLLECTOR_ID);
    });
  });
  describe("Treasury", function () {
    it("Should allow a Founder to withdraw all accumulated revenue", async function () {
      const { shop, founder, buyer, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const standardPrice = await shop.getPrice(STANDARD_ID, 1n);
      const collectorPrice = await shop.getPrice(COLLECTOR_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: standardPrice });
      await shop
        .connect(buyer)
        .buy(COLLECTOR_ID, 1n, { value: collectorPrice });
      const expectedRevenue = standardPrice + collectorPrice;
      const treasuryBalanceBefore = await ethers.provider.getBalance(
        treasury.address,
      );
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(expectedRevenue);
      await expect(shop.connect(founder).withdraw())
        .to.emit(shop, "Withdrawal")
        .withArgs(founder.address, treasury.address, expectedRevenue);
      expect(await ethers.provider.getBalance(treasury.address)).to.equal(
        treasuryBalanceBefore + expectedRevenue,
      );
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
    });
    it("Should reject withdrawal requests from non-Founders", async function () {
      const { shop, buyer, deployer, treasury, user } =
        await networkHelpers.loadFixture(deployShopFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      for (const account of [buyer, deployer, treasury, user]) {
        await expect(
          shop.connect(account).withdraw(),
        ).to.be.revertedWithCustomError(shop, "NotFounder");
      }
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price);
    });
    it("Should reject withdrawals when the shop balance is empty", async function () {
      const { shop, founder } = await networkHelpers.loadFixture(
        deployShopFixture,
      );
      await expect(
        shop.connect(founder).withdraw(),
      ).to.be.revertedWithCustomError(shop, "EmptyBalance");
    });
    it("Should allow withdrawals while the shop is paused", async function () {
      const { shop, founder, buyer, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      await shop.connect(founder).pause();
      const treasuryBalanceBefore = await ethers.provider.getBalance(
        treasury.address,
      );
      await shop.connect(founder).withdraw();
      expect(await ethers.provider.getBalance(treasury.address)).to.equal(
        treasuryBalanceBefore + price,
      );
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
      expect(await shop.paused()).to.equal(true);
    });
    it("Should allow withdrawals when the oracle is unavailable", async function () {
      const { shop, feed, founder, buyer, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      await feed.setUnavailable(true);
      const treasuryBalanceBefore = await ethers.provider.getBalance(
        treasury.address,
      );
      await shop.connect(founder).withdraw();
      expect(await ethers.provider.getBalance(treasury.address)).to.equal(
        treasuryBalanceBefore + price,
      );
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
    });
    it("Should allow new purchases and withdrawals after a successful withdrawal", async function () {
      const { shop, assets, founder, buyer, treasury } =
        await networkHelpers.loadFixture(deployShopFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      const treasuryBalanceBefore = await ethers.provider.getBalance(
        treasury.address,
      );
      for (let i = 0; i < 2; i++) {
        await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
        await shop.connect(founder).withdraw();
        expect(
          await ethers.provider.getBalance(await shop.getAddress()),
        ).to.equal(0n);
      }
      expect(await assets.balanceOf(buyer.address, STANDARD_ID)).to.equal(2n);
      expect(await ethers.provider.getBalance(treasury.address)).to.equal(
        treasuryBalanceBefore + price * 2n,
      );
    });
    it("Should preserve all funds when a treasury rejects payment and allow a later withdrawal", async function () {
      const { assets, oracle, founder, buyer } =
        await networkHelpers.loadFixture(deployShopFixture);
      const mockTreasury = await ethers.deployContract("MockTreasury");
      await mockTreasury.waitForDeployment();
      const shop = await ethers.deployContract("RaiataShop", [
        await assets.getAddress(),
        await oracle.getAddress(),
        await mockTreasury.getAddress(),
        PAYMENT_TOLERANCE,
        INITIAL_PRODUCTS,
      ]);
      await shop.waitForDeployment();
      await assets.grantRole(
        await assets.getMinterRole(STANDARD_ID),
        await shop.getAddress(),
      );
      await mockTreasury.setRejectingPayments(true);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      await expect(
        shop.connect(founder).withdraw(),
      ).to.be.revertedWithCustomError(shop, "WithdrawalFailed");
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price);
      expect(
        await ethers.provider.getBalance(await mockTreasury.getAddress()),
      ).to.equal(0n);
      await mockTreasury.setRejectingPayments(false);
      await expect(shop.connect(founder).withdraw())
        .to.emit(shop, "Withdrawal")
        .withArgs(founder.address, await mockTreasury.getAddress(), price);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
      expect(
        await ethers.provider.getBalance(await mockTreasury.getAddress()),
      ).to.equal(price);
    });
  });
  /* tests créé pour verifier qu'un contrat de reentrance créé en mock ne fonctionne pas...
  /* mais les controles de GPT ne m'ont pas permis de creer efficacement ce mock :) 
  /* TODO: le faire moi meme quand j'aurais le temps... et mettre dans un autre fichier...
  /* je garde les tests prevu pour futur approfondissements...
  describe("Reentrancy security", function () {
    async function deployReentrantFixture() {
      const base = await deployShopFixture();
      const { assets, oracle } = base;
      const actor = await ethers.deployContract("MockReentrantActor");
      await actor.waitForDeployment();
      const actorAddress = await actor.getAddress();
      await assets.mint(actorAddress, FOUNDER_ID, 1n);
      const shop = await ethers.deployContract("RaiataShop", [
        await assets.getAddress(),
        await oracle.getAddress(),
        actorAddress,
        PAYMENT_TOLERANCE,
        INITIAL_PRODUCTS,
      ]);
      await shop.waitForDeployment();
      await assets.grantRole(
        await assets.getMinterRole(STANDARD_ID),
        await shop.getAddress(),
      );
      await assets.grantRole(
        await assets.getMinterRole(COLLECTOR_ID),
        await shop.getAddress(),
      );
      return { ...base, shop, actor, actorAddress };
    }
    it("Should prevent a reentrant purchase during ERC1155 minting", async function () {
      const { shop, assets, actor, actorAddress, buyer } =
        await networkHelpers.loadFixture(deployReentrantFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await actor.configureAttack(
        await shop.getAddress(),
        1,
        STANDARD_ID,
        price,
      );
      await actor
        .connect(buyer)
        .purchase(STANDARD_ID, 1n, price, { value: price * 2n });
      expect(await actor.attempted()).to.equal(true);
      expect(await actor.reentrySucceeded()).to.equal(false);
      expect(await actor.lastRevertData()).to.equal(
        shop.interface.encodeErrorResult("ReentrancyGuardReentrantCall"),
      );
      expect(await assets.balanceOf(actorAddress, STANDARD_ID)).to.equal(1n);
      expect(await assets["totalSupply(uint256)"](STANDARD_ID)).to.equal(1n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price);
      expect(await ethers.provider.getBalance(actorAddress)).to.equal(price);
    });
    it("Should prevent a reentrant withdrawal during ERC1155 minting", async function () {
      const { shop, assets, actor, actorAddress, buyer } =
        await networkHelpers.loadFixture(deployReentrantFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      await actor.configureAttack(await shop.getAddress(), 2, STANDARD_ID, 0n);
      await actor
        .connect(buyer)
        .purchase(STANDARD_ID, 1n, price, { value: price });
      expect(await actor.attempted()).to.equal(true);
      expect(await actor.reentrySucceeded()).to.equal(false);
      expect(await actor.lastRevertData()).to.equal(
        shop.interface.encodeErrorResult("ReentrancyGuardReentrantCall"),
      );
      expect(await assets.balanceOf(actorAddress, STANDARD_ID)).to.equal(1n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(price * 2n);
      expect(await ethers.provider.getBalance(actorAddress)).to.equal(0n);
    });
    it("Should prevent a reentrant withdrawal from the treasury", async function () {
      const { shop, actor, actorAddress, founder, buyer } =
        await networkHelpers.loadFixture(deployReentrantFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      await actor.configureAttack(await shop.getAddress(), 2, STANDARD_ID, 0n);
      await expect(shop.connect(founder).withdraw())
        .to.emit(shop, "Withdrawal")
        .withArgs(founder.address, actorAddress, price);
      expect(await actor.attempted()).to.equal(true);
      expect(await actor.reentrySucceeded()).to.equal(false);
      expect(await actor.lastRevertData()).to.equal(
        shop.interface.encodeErrorResult("ReentrancyGuardReentrantCall"),
      );
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
      expect(await ethers.provider.getBalance(actorAddress)).to.equal(price);
    });
    it("Should prevent a reentrant purchase during a treasury withdrawal", async function () {
      const { shop, assets, actor, actorAddress, founder, buyer } =
        await networkHelpers.loadFixture(deployReentrantFixture);
      const price = await shop.getPrice(STANDARD_ID, 1n);
      await shop.connect(buyer).buy(STANDARD_ID, 1n, { value: price });
      await actor.configureAttack(
        await shop.getAddress(),
        1,
        STANDARD_ID,
        price,
      );
      await shop.connect(founder).withdraw();
      expect(await actor.attempted()).to.equal(true);
      expect(await actor.reentrySucceeded()).to.equal(false);
      expect(await actor.lastRevertData()).to.equal(
        shop.interface.encodeErrorResult("ReentrancyGuardReentrantCall"),
      );
      expect(await assets.balanceOf(actorAddress, STANDARD_ID)).to.equal(0n);
      expect(await assets["totalSupply(uint256)"](STANDARD_ID)).to.equal(1n);
      expect(
        await ethers.provider.getBalance(await shop.getAddress()),
      ).to.equal(0n);
      expect(await ethers.provider.getBalance(actorAddress)).to.equal(price);
    });
  });
  */
});
