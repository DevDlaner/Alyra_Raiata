// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {RaiataAssets} from "./RaiataAssets.sol";
import {RaiataOracle} from "./RaiataOracle.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
/// @title RaiataShop
/// @author Renald GRANDJEAN
/// @notice Sells ERC-1155 assets in ETH at fixed USD prices.
/// @dev Catalog, prices, treasury, oracle and tolerance are fixed at deployment.
contract RaiataShop is Pausable, ReentrancyGuard {
    RaiataAssets public immutable assets;
    RaiataOracle public immutable oracle;
    address payable public immutable treasury;
    /// @notice Maximum payment deviation in basis points.
    uint256 public immutable paymentToleranceBps;
    uint256 public constant FOUNDER_TOKEN_ID = 0;
    /// @dev 10000 basis points equal 100 percent.
    uint256 public constant BPS_DENOMINATOR = 10000;
    /// @dev 500 basis points equal 5 percent.
    uint256 public constant MAX_TOLERANCE_BPS = 500;
    /// @dev exists distinguishes registered products from default mapping values.
    struct Product {
        bool exists;
        uint256 priceUsdCents;
        bool enabled;
    }
    /// @dev Product configuration used at deployment.
    struct ProductConfig {
        uint256 tokenId;
        uint256 priceUsdCents;
        bool enabled;
    }
    mapping(uint256 => Product) private products;
    uint256[] private productIds;
    error InvalidAssetsContract();
    error InvalidOracleContract();
    error OracleAssetsMismatch();
    error InvalidTreasury();
    error InvalidPaymentTolerance();
    error EmptyCatalog();
    error FounderNotForSale();
    error AssetNotFound(uint256 tokenId);
    error ProductAlreadyExists(uint256 tokenId);
    error ProductNotFound(uint256 tokenId);
    error ProductDisabled(uint256 tokenId);
    error InvalidPrice();
    error InvalidQuantity();
    error PriceOverflow();
    error NotFounder();
    error PaymentOutsideTolerance(
        uint256 requiredAmount,
        uint256 receivedAmount
    );
    error EmptyBalance();
    error WithdrawalFailed();
    /// @notice Records a product added at deployment.
    event ProductConfigured(
        uint256 indexed tokenId,
        uint256 priceUsdCents,
        bool enabled
    );
    /// @notice Records a change in product availability.
    event ProductEnabledUpdated(uint256 indexed tokenId, bool enabled);
    /// @notice Records a successful purchase; both amounts are in wei.
    event Purchase(
        address indexed buyer,
        uint256 indexed tokenId,
        uint256 quantity,
        uint256 requiredAmount,
        uint256 paidAmount
    );
    /// @notice Records a successful treasury withdrawal in wei.
    event Withdrawal(
        address indexed founder,
        address indexed treasury,
        uint256 amount
    );
    /// @dev Administration rights follow current Founder token ownership.
    modifier onlyFounder() {
        if (assets.balanceOf(msg.sender, FOUNDER_TOKEN_ID) == 0)
            revert NotFounder();
        _;
    }
    /// @notice Initializes the permanent catalog and validates deployment parameters.
    /// @dev The shop must receive token-specific minting roles separately.
    constructor(
        address assetsAddress,
        address oracleAddress,
        address treasuryAddress,
        uint256 toleranceBps,
        ProductConfig[] memory initialProducts
    ) {
        if (assetsAddress.code.length == 0) revert InvalidAssetsContract();
        if (oracleAddress.code.length == 0) revert InvalidOracleContract();
        if (treasuryAddress == address(0) || treasuryAddress == address(this))
            revert InvalidTreasury();
        if (toleranceBps > MAX_TOLERANCE_BPS) revert InvalidPaymentTolerance();
        if (initialProducts.length == 0) revert EmptyCatalog();
        assets = RaiataAssets(assetsAddress);
        oracle = RaiataOracle(oracleAddress);
        if (address(oracle.assets()) != assetsAddress)
            revert OracleAssetsMismatch();
        treasury = payable(treasuryAddress);
        paymentToleranceBps = toleranceBps;
        for (uint256 i = 0; i < initialProducts.length; i++) {
            ProductConfig memory config = initialProducts[i];
            if (config.tokenId == FOUNDER_TOKEN_ID) revert FounderNotForSale();
            if (!assets.assetExists(config.tokenId))
                revert AssetNotFound(config.tokenId);
            if (products[config.tokenId].exists)
                revert ProductAlreadyExists(config.tokenId);
            if (config.priceUsdCents == 0) revert InvalidPrice();
            products[config.tokenId] = Product(
                true,
                config.priceUsdCents,
                config.enabled
            );
            productIds.push(config.tokenId);
            emit ProductConfigured(
                config.tokenId,
                config.priceUsdCents,
                config.enabled
            );
        }
    }
    /// @notice Returns all configured product IDs, including disabled products.
    function getProductIds() external view returns (uint256[] memory) {
        return productIds;
    }
    /// @notice Returns a registered product configuration.
    function getProduct(uint256 tokenId) public view returns (Product memory) {
        if (!products[tokenId].exists) revert ProductNotFound(tokenId);
        return products[tokenId];
    }
    /// @notice Returns the current total price in wei for the requested quantity.
    /// @dev Quotes remain available for paused or disabled sales.
    function getPrice(
        uint256 tokenId,
        uint256 quantity
    ) external view returns (uint256) {
        Product memory product = getProduct(tokenId);
        return _calculatePrice(product.priceUsdCents, quantity);
    }
    /// @dev Checks quantity and multiplication overflow before oracle conversion.
    function _calculatePrice(
        uint256 unitPrice,
        uint256 quantity
    ) private view returns (uint256) {
        if (quantity == 0) revert InvalidQuantity();
        if (quantity > type(uint256).max / unitPrice) revert PriceOverflow();
        return oracle.usdToWei(unitPrice * quantity);
    }
    /// @notice Purchases an enabled product using ETH.
    /// @dev Payment tolerance applies in both directions; the full payment is retained without refund.
    function buy(
        uint256 tokenId,
        uint256 quantity
    ) external payable whenNotPaused nonReentrant {
        Product memory product = getProduct(tokenId);
        if (!product.enabled) revert ProductDisabled(tokenId);
        uint256 requiredAmount = _calculatePrice(
            product.priceUsdCents,
            quantity
        );
        uint256 tolerance = Math.mulDiv(
            requiredAmount,
            paymentToleranceBps,
            BPS_DENOMINATOR
        );
        uint256 difference = msg.value >= requiredAmount
            ? msg.value - requiredAmount
            : requiredAmount - msg.value;
        if (difference > tolerance)
            revert PaymentOutsideTolerance(requiredAmount, msg.value);
        assets.mint(msg.sender, tokenId, quantity);
        emit Purchase(msg.sender, tokenId, quantity, requiredAmount, msg.value);
    }
    /// @notice Allows a Founder to enable or disable a product, even while paused.
    function setProductEnabled(
        uint256 tokenId,
        bool enabled
    ) external onlyFounder {
        if (!products[tokenId].exists) revert ProductNotFound(tokenId);
        products[tokenId].enabled = enabled;
        emit ProductEnabledUpdated(tokenId, enabled);
    }
    /// @notice Suspends purchases without blocking quotes, administration or withdrawals.
    function pause() external onlyFounder {
        _pause();
    }
    /// @notice Resumes purchases without changing individual product availability.
    function unpause() external onlyFounder {
        _unpause();
    }
    /// @notice Allows a Founder to send the entire shop balance to the fixed treasury.
    /// @dev Withdrawals remain available while paused.
    function withdraw() external onlyFounder nonReentrant {
        uint256 amount = address(this).balance;
        if (amount == 0) revert EmptyBalance();
        (bool success, ) = treasury.call{value: amount}("");
        if (!success) revert WithdrawalFailed();
        emit Withdrawal(msg.sender, treasury, amount);
    }
}
