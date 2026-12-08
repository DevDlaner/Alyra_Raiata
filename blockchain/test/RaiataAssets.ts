import { expect } from "chai";
import { describe, it } from "mocha";
import { network } from "hardhat";
const { ethers, networkHelpers } = await network.create();
describe("RaiataAssets", function () {
  async function deployAssetsFixture() {
    const [deployer, admin, user] = await ethers.getSigners();
    const assets = await ethers.deployContract(
      "RaiataAssets",
      [admin.address],
      deployer,
    );
    await assets.waitForDeployment();
    return { assets, deployer, admin, user };
  }
  async function configuredAssetsFixture() {
    const { assets, deployer, admin, user } = await deployAssetsFixture();
    const [, , , shop] = await ethers.getSigners();
    await assets.connect(admin).createAsset(0n, 0n, "ipfs://founder");
    await assets.connect(admin).createAsset(1n, 0n, "ipfs://standard");
    await assets.connect(admin).createAsset(2n, 100n, "ipfs://collector");
    await assets
      .connect(admin)
      .grantRole(await assets.getMinterRole(0n), admin.address);
    await assets
      .connect(admin)
      .grantRole(await assets.getMinterRole(1n), shop.address);
    await assets
      .connect(admin)
      .grantRole(await assets.getMinterRole(2n), shop.address);
    return { assets, deployer, admin, user, shop };
  }
  describe("Deployment", function () {
    it("Should deploy with a valid administrator", async function () {
      const { assets } = await networkHelpers.loadFixture(deployAssetsFixture);
      const address = await assets.getAddress();
      expect(await ethers.provider.getCode(address)).to.not.equal("0x");
    });
    it("Should grant initial roles to the administrator", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      expect(
        await assets.hasRole(await assets.DEFAULT_ADMIN_ROLE(), admin.address),
      ).to.equal(true);
      expect(
        await assets.hasRole(await assets.CREATOR_ROLE(), admin.address),
      ).to.equal(true);
    });
    it("Should not grant initial roles to the deployer", async function () {
      const { assets, deployer } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      expect(
        await assets.hasRole(
          await assets.DEFAULT_ADMIN_ROLE(),
          deployer.address,
        ),
      ).to.equal(false);
      expect(
        await assets.hasRole(await assets.CREATOR_ROLE(), deployer.address),
      ).to.equal(false);
    });
    it("Should reject a zero address administrator", async function () {
      const { assets, deployer } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await expect(
        ethers.deployContract("RaiataAssets", [ethers.ZeroAddress], deployer),
      ).to.be.revertedWithCustomError(assets, "InvalidAdmin");
    });
    it("Should reject asset creation by an unauthorized user", async function () {
      const { assets, user } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await expect(
        assets.connect(user).createAsset(1n, 0n, "ipfs://test-standard"),
      )
        .to.be.revertedWithCustomError(
          assets,
          "AccessControlUnauthorizedAccount",
        )
        .withArgs(user.address, await assets.CREATOR_ROLE());
    });
  });
  describe("Asset creation", function () {
    it("Should create an unlimited asset", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await assets.connect(admin).createAsset(1n, 0n, "ipfs://standard");
      const asset = await assets.getAsset(1n);
      expect(asset.exists).to.equal(true);
      expect(asset.maxSupply).to.equal(0n);
      expect(asset.totalMinted).to.equal(0n);
      expect(asset.uri).to.equal("ipfs://standard");
      expect(await assets.assetExists(1n)).to.equal(true);
      expect(await assets["totalSupply(uint256)"](1n)).to.equal(0n);
      expect(await assets.exists(1n)).to.equal(false);
    });
    it("Should create a limited asset", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await assets.connect(admin).createAsset(2n, 100n, "ipfs://collector");
      const asset = await assets.getAsset(2n);
      expect(asset.exists).to.equal(true);
      expect(asset.maxSupply).to.equal(100n);
      expect(asset.totalMinted).to.equal(0n);
      expect(await assets["totalSupply(uint256)"](2n)).to.equal(0n);
    });
    it("Should allow token ID zero", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await assets.connect(admin).createAsset(0n, 0n, "ipfs://founder");
      expect(await assets.assetExists(0n)).to.equal(true);
      expect(await assets.uri(0n)).to.equal("ipfs://founder");
    });
    it("Should reject an existing asset ID", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await assets.connect(admin).createAsset(2n, 100n, "ipfs://collector");
      await expect(
        assets.connect(admin).createAsset(2n, 200n, "ipfs://collector-new"),
      )
        .to.be.revertedWithCustomError(assets, "AssetAlreadyExists")
        .withArgs(2n);
      const asset = await assets.getAsset(2n);
      expect(asset.maxSupply).to.equal(100n);
      expect(asset.uri).to.equal("ipfs://collector");
    });
    it("Should reject an empty metadata URI", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      await expect(
        assets.connect(admin).createAsset(1n, 0n, ""),
      ).to.be.revertedWithCustomError(assets, "InvalidURI");
      expect(await assets.assetExists(1n)).to.equal(false);
    });
    it("Should reject reading an unknown asset", async function () {
      const { assets } = await networkHelpers.loadFixture(deployAssetsFixture);
      expect(await assets.assetExists(99n)).to.equal(false);
      expect(await assets.uri(99n)).to.equal("");
      await expect(assets.getAsset(99n))
        .to.be.revertedWithCustomError(assets, "AssetNotFound")
        .withArgs(99n);
    });
    it("Should emit asset creation and metadata events", async function () {
      const { assets, admin } = await networkHelpers.loadFixture(
        deployAssetsFixture,
      );
      const transaction = await assets
        .connect(admin)
        .createAsset(2n, 100n, "ipfs://collector");
      await expect(transaction)
        .to.emit(assets, "AssetCreated")
        .withArgs(2n, 100n, "ipfs://collector");
      await expect(transaction)
        .to.emit(assets, "URI")
        .withArgs("ipfs://collector", 2n);
      expect(await assets.uri(2n)).to.equal("ipfs://collector");
    });
  });
  describe("Minting", function () {
    it("Should mint tokens with the authorized minter role", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      const transaction = await assets.connect(shop).mint(user.address, 1n, 5n);
      expect(await assets.balanceOf(user.address, 1n)).to.equal(5n);
      expect(await assets["totalSupply(uint256)"](1n)).to.equal(5n);
      expect((await assets.getAsset(1n)).totalMinted).to.equal(5n);
      expect(await assets.exists(1n)).to.equal(true);
      await expect(transaction)
        .to.emit(assets, "TransferSingle")
        .withArgs(shop.address, ethers.ZeroAddress, user.address, 1n, 5n);
    });
    it("Should mint unlimited assets without a supply cap", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 1n, 10000n);
      await assets.connect(shop).mint(user.address, 1n, 10000n);
      expect(await assets.balanceOf(user.address, 1n)).to.equal(20000n);
      expect((await assets.getAsset(1n)).totalMinted).to.equal(20000n);
    });
    it("Should allow minting up to the exact supply cap", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 2n, 60n);
      await assets.connect(shop).mint(user.address, 2n, 40n);
      expect(await assets.balanceOf(user.address, 2n)).to.equal(100n);
      expect(await assets["totalSupply(uint256)"](2n)).to.equal(100n);
      expect((await assets.getAsset(2n)).totalMinted).to.equal(100n);
    });
    it("Should reject minting above the supply cap", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 2n, 90n);
      await expect(assets.connect(shop).mint(user.address, 2n, 11n))
        .to.be.revertedWithCustomError(assets, "MaxSupplyExceeded")
        .withArgs(2n, 11n, 10n);
      expect(await assets.balanceOf(user.address, 2n)).to.equal(90n);
      expect((await assets.getAsset(2n)).totalMinted).to.equal(90n);
    });
    it("Should reject minting by an unauthorized user", async function () {
      const { assets, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await expect(assets.connect(user).mint(user.address, 1n, 1n))
        .to.be.revertedWithCustomError(
          assets,
          "AccessControlUnauthorizedAccount",
        )
        .withArgs(user.address, await assets.getMinterRole(1n));
    });
    it("Should reject minting an unknown asset", async function () {
      const { assets, admin, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets
        .connect(admin)
        .grantRole(await assets.getMinterRole(99n), admin.address);
      await expect(assets.connect(admin).mint(user.address, 99n, 1n))
        .to.be.revertedWithCustomError(assets, "AssetNotFound")
        .withArgs(99n);
    });
    it("Should reject minting a zero quantity", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await expect(
        assets.connect(shop).mint(user.address, 1n, 0n),
      ).to.be.revertedWithCustomError(assets, "InvalidQuantity");
    });
    it("Should allow additional Founder tokens to be minted", async function () {
      const { assets, admin, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(admin).mint(admin.address, 0n, 3n);
      await assets.connect(admin).mint(user.address, 0n, 1n);
      expect(await assets.balanceOf(admin.address, 0n)).to.equal(3n);
      expect(await assets.balanceOf(user.address, 0n)).to.equal(1n);
      expect(await assets["totalSupply(uint256)"](0n)).to.equal(4n);
    });
    it("Should prevent the shop from minting Founder tokens", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await expect(assets.connect(shop).mint(user.address, 0n, 1n))
        .to.be.revertedWithCustomError(
          assets,
          "AccessControlUnauthorizedAccount",
        )
        .withArgs(shop.address, await assets.getMinterRole(0n));
      expect((await assets.getAsset(0n)).totalMinted).to.equal(0n);
    });
    it("Should roll back historical supply when minting fails", async function () {
      const { assets, shop } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await expect(assets.connect(shop).mint(ethers.ZeroAddress, 2n, 10n))
        .to.be.revertedWithCustomError(assets, "ERC1155InvalidReceiver")
        .withArgs(ethers.ZeroAddress);
      expect((await assets.getAsset(2n)).totalMinted).to.equal(0n);
      expect(await assets["totalSupply(uint256)"](2n)).to.equal(0n);
    });
    it("Should prevent minting after minter role revocation", async function () {
      const { assets, admin, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      const minterRole = await assets.getMinterRole(1n);
      await assets.connect(shop).mint(user.address, 1n, 1n);
      await assets.connect(admin).revokeRole(minterRole, shop.address);
      expect(await assets.hasRole(minterRole, shop.address)).to.equal(false);
      await expect(assets.connect(shop).mint(user.address, 1n, 1n))
        .to.be.revertedWithCustomError(
          assets,
          "AccessControlUnauthorizedAccount",
        )
        .withArgs(shop.address, minterRole);
      expect(await assets.balanceOf(user.address, 1n)).to.equal(1n);
      expect(
        await assets.hasRole(await assets.getMinterRole(2n), shop.address),
      ).to.equal(true);
    });
  });
  describe("Transfer & Burn", function () {
    it("Should transfer tokens between users", async function () {
      const { assets, shop, user, deployer } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 1n, 10n);
      const transaction = await assets
        .connect(user)
        .safeTransferFrom(user.address, deployer.address, 1n, 4n, "0x");
      expect(await assets.balanceOf(user.address, 1n)).to.equal(6n);
      expect(await assets.balanceOf(deployer.address, 1n)).to.equal(4n);
      expect(await assets["totalSupply(uint256)"](1n)).to.equal(10n);
      expect((await assets.getAsset(1n)).totalMinted).to.equal(10n);
      await expect(transaction)
        .to.emit(assets, "TransferSingle")
        .withArgs(user.address, user.address, deployer.address, 1n, 4n);
    });
    it("Should reject an unauthorized transfer", async function () {
      const { assets, shop, user, deployer } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 1n, 10n);
      await expect(
        assets
          .connect(deployer)
          .safeTransferFrom(user.address, deployer.address, 1n, 4n, "0x"),
      )
        .to.be.revertedWithCustomError(assets, "ERC1155MissingApprovalForAll")
        .withArgs(deployer.address, user.address);
      expect(await assets.balanceOf(user.address, 1n)).to.equal(10n);
    });
    it("Should allow an approved operator to transfer tokens", async function () {
      const { assets, shop, user, deployer } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 1n, 10n);
      await assets.connect(user).setApprovalForAll(deployer.address, true);
      expect(
        await assets.isApprovedForAll(user.address, deployer.address),
      ).to.equal(true);
      await assets
        .connect(deployer)
        .safeTransferFrom(user.address, deployer.address, 1n, 4n, "0x");
      expect(await assets.balanceOf(user.address, 1n)).to.equal(6n);
      expect(await assets.balanceOf(deployer.address, 1n)).to.equal(4n);
    });
    it("Should transfer multiple asset types in a single transaction", async function () {
      const { assets, shop, user, deployer } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 1n, 10n);
      await assets.connect(shop).mint(user.address, 2n, 5n);
      const transaction = await assets
        .connect(user)
        .safeBatchTransferFrom(
          user.address,
          deployer.address,
          [1n, 2n],
          [4n, 2n],
          "0x",
        );
      expect(await assets.balanceOf(user.address, 1n)).to.equal(6n);
      expect(await assets.balanceOf(user.address, 2n)).to.equal(3n);
      expect(await assets.balanceOf(deployer.address, 1n)).to.equal(4n);
      expect(await assets.balanceOf(deployer.address, 2n)).to.equal(2n);
      expect(await assets["totalSupply()"]()).to.equal(15n);
      await expect(transaction)
        .to.emit(assets, "TransferBatch")
        .withArgs(
          user.address,
          user.address,
          deployer.address,
          [1n, 2n],
          [4n, 2n],
        );
    });
    it("Should allow users to burn their own tokens", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 2n, 10n);
      const transaction = await assets.connect(user).burn(2n, 4n);
      expect(await assets.balanceOf(user.address, 2n)).to.equal(6n);
      expect(await assets["totalSupply(uint256)"](2n)).to.equal(6n);
      expect(await assets["totalSupply()"]()).to.equal(6n);
      expect((await assets.getAsset(2n)).totalMinted).to.equal(10n);
      await expect(transaction)
        .to.emit(assets, "TransferSingle")
        .withArgs(user.address, user.address, ethers.ZeroAddress, 2n, 4n);
    });
    it("Should reject burning more tokens than owned", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 2n, 5n);
      await expect(assets.connect(user).burn(2n, 6n))
        .to.be.revertedWithCustomError(assets, "ERC1155InsufficientBalance")
        .withArgs(user.address, 5n, 6n, 2n);
      expect(await assets.balanceOf(user.address, 2n)).to.equal(5n);
    });
    it("Should reject burning a zero quantity", async function () {
      const { assets, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await expect(
        assets.connect(user).burn(2n, 0n),
      ).to.be.revertedWithCustomError(assets, "InvalidQuantity");
    });
    it("Should reject burning an unknown asset", async function () {
      const { assets, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await expect(assets.connect(user).burn(99n, 1n))
        .to.be.revertedWithCustomError(assets, "AssetNotFound")
        .withArgs(99n);
    });
    it("Should preserve asset registration after all tokens are burned", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 2n, 10n);
      await assets.connect(user).burn(2n, 10n);
      expect(await assets.balanceOf(user.address, 2n)).to.equal(0n);
      expect(await assets["totalSupply(uint256)"](2n)).to.equal(0n);
      expect(await assets.assetExists(2n)).to.equal(true);
      expect(await assets.exists(2n)).to.equal(false);
      expect((await assets.getAsset(2n)).totalMinted).to.equal(10n);
      expect(await assets.uri(2n)).to.equal("ipfs://collector");
    });
    it("Should prevent burning from restoring minting capacity", async function () {
      const { assets, shop, user } = await networkHelpers.loadFixture(
        configuredAssetsFixture,
      );
      await assets.connect(shop).mint(user.address, 2n, 100n);
      await assets.connect(user).burn(2n, 40n);
      await expect(assets.connect(shop).mint(user.address, 2n, 1n))
        .to.be.revertedWithCustomError(assets, "MaxSupplyExceeded")
        .withArgs(2n, 1n, 0n);
      expect(await assets["totalSupply(uint256)"](2n)).to.equal(60n);
      expect((await assets.getAsset(2n)).totalMinted).to.equal(100n);
    });
  });
  describe("Interface support", function () {
    it("Should support all implemented interfaces", async function () {
      const { assets } = await networkHelpers.loadFixture(deployAssetsFixture);
      expect(await assets.supportsInterface("0x01ffc9a7")).to.equal(true);
      expect(await assets.supportsInterface("0xd9b67a26")).to.equal(true);
      expect(await assets.supportsInterface("0x0e89341c")).to.equal(true);
      expect(await assets.supportsInterface("0x7965db0b")).to.equal(true);
    });
    it("Should reject unsupported interfaces", async function () {
      const { assets } = await networkHelpers.loadFixture(deployAssetsFixture);
      expect(await assets.supportsInterface("0xffffffff")).to.equal(false);
    });
  });
});
