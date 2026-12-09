// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {RaiataAssets} from "./RaiataAssets.sol";
import {RaiataOracle} from "./RaiataOracle.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
/// @title RaiataShop
/// @author Renald Grandjean
/// @notice Allows users to purchase RAIATA assets with ETH using USD-denominated prices.
/// @dev The product catalog, unit prices, treasury, oracle and payment tolerance are
/// configured at deployment and cannot be changed afterwards.
/// Administration rights are granted to Founder token holders.
/// Purchases can be paused globally or disabled individually for each product.
contract RaiataShop is Pausable, ReentrancyGuard {
    /// @notice The RAIATA ERC1155 asset contract.
    RaiataAssets public immutable assets;
    /// @notice The oracle used to convert USD prices into Wei.
    RaiataOracle public immutable oracle;
    /// @notice The immutable address receiving all withdrawn funds.
    address payable public immutable treasury;
    /// @notice The maximum accepted payment deviation, expressed in basis points.
    uint256 public immutable paymentToleranceBps;
    /// @notice The token ID granting Founder administration rights.
    uint256 public constant FOUNDER_TOKEN_ID = 0;
    /// @notice The denominator used for basis point calculations.
    /// @dev 10000 basis points represent 100 percent.
    uint256 public constant BPS_DENOMINATOR = 10000;
    /// @notice The maximum configurable payment tolerance.
    /// @dev 500 basis points represent 5 percent.
    uint256 public constant MAX_TOLERANCE_BPS = 500;
    /// @notice Represents a product available in the shop catalog.
    /// @dev The existence flag distinguishes configured products from default mapping values.
    /// The unit price is expressed in USD cents.
    /// The enabled flag determines whether purchases are allowed.
    struct Product {
        bool exists;
        uint256 priceUsdCents;
        bool enabled;
    }
    /// @notice Defines the initial configuration of a product.
    /// @dev Used exclusively during contract deployment.
    struct ProductConfig {
        uint256 tokenId;
        uint256 priceUsdCents;
        bool enabled;
    }
    /// @dev Stores product information indexed by ERC1155 token ID.
    mapping(uint256 => Product) private products;
    /// @dev Stores all configured product token IDs for catalog enumeration.
    uint256[] private productIds;
    /// @notice Raised when the assets address does not contain contract code.
    error InvalidAssetsContract();
    /// @notice Raised when the oracle address does not contain contract code.
    error InvalidOracleContract();
    /// @notice Raised when the oracle references a different assets contract.
    error OracleAssetsMismatch();
    /// @notice Raised when the treasury address is zero or the shop itself.
    error InvalidTreasury();
    /// @notice Raised when the configured payment tolerance exceeds the maximum.
    error InvalidPaymentTolerance();
    /// @notice Raised when no products are provided during deployment.
    error EmptyCatalog();
    /// @notice Raised when the Founder token is included in the shop catalog.
    error FounderNotForSale();
    /// @notice Raised when the specified asset does not exist in RaiataAssets.
    /// @param tokenId The ID of the missing asset.
    error AssetNotFound(uint256 tokenId);
    /// @notice Raised when a product is configured more than once.
    /// @param tokenId The ID of the duplicate product.
    error ProductAlreadyExists(uint256 tokenId);
    /// @notice Raised when a product does not exist in the shop catalog.
    /// @param tokenId The ID of the missing product.
    error ProductNotFound(uint256 tokenId);
    /// @notice Raised when a purchase is attempted for a disabled product.
    /// @param tokenId The ID of the disabled product.
    error ProductDisabled(uint256 tokenId);
    /// @notice Raised when a product is configured with a zero price.
    error InvalidPrice();
    /// @notice Raised when the requested quantity is zero.
    error InvalidQuantity();
    /// @notice Raised when the total USD price exceeds uint256 capacity.
    error PriceOverflow();
    /// @notice Raised when the caller does not hold a Founder token.
    error NotFounder();
    /// @notice Raised when the payment deviation exceeds the configured tolerance.
    /// @param requiredAmount The calculated purchase price in Wei.
    /// @param receivedAmount The actual payment received in Wei.
    error PaymentOutsideTolerance(
        uint256 requiredAmount,
        uint256 receivedAmount
    );
    /// @notice Raised when a withdrawal is requested with an empty shop balance.
    error EmptyBalance();
    /// @notice Raised when the ETH transfer to the treasury fails.
    error WithdrawalFailed();
    /// @notice Emitted when a product is added to the catalog during deployment.
    /// @param tokenId The ERC1155 token ID associated with the product.
    /// @param priceUsdCents The unit price expressed in USD cents.
    /// @param enabled Whether the product is initially available for purchase.
    event ProductConfigured(
        uint256 indexed tokenId,
        uint256 priceUsdCents,
        bool enabled
    );
    /// @notice Emitted when a product's availability is updated.
    /// @param tokenId The ID of the updated product.
    /// @param enabled The new availability status.
    event ProductEnabledUpdated(uint256 indexed tokenId, bool enabled);
    /// @notice Emitted after a successful purchase and asset minting.
    /// @param buyer The address receiving the purchased assets.
    /// @param tokenId The ID of the purchased product.
    /// @param quantity The number of purchased units.
    /// @param requiredAmount The calculated purchase price in Wei.
    /// @param paidAmount The actual amount paid in Wei.
    event Purchase(
        address indexed buyer,
        uint256 indexed tokenId,
        uint256 quantity,
        uint256 requiredAmount,
        uint256 paidAmount
    );
    /// @notice Emitted after a successful withdrawal to the treasury.
    /// @param founder The Founder address initiating the withdrawal.
    /// @param treasury The address receiving the withdrawn funds.
    /// @param amount The withdrawn amount in Wei.
    event Withdrawal(
        address indexed founder,
        address indexed treasury,
        uint256 amount
    );
    /// @dev Restricts access to addresses currently holding at least one Founder token.
    /// Administration rights follow token ownership and are not tied to the deployer.
    modifier onlyFounder() {
        if (assets.balanceOf(msg.sender, FOUNDER_TOKEN_ID) == 0)
            revert NotFounder();
        _;
    }
    /// @notice Deploys the shop and initializes its permanent product catalog.
    /// @dev Validates contract addresses, oracle consistency, treasury address,
    /// payment tolerance and all initial product configurations.
    /// Products must reference existing assets, have unique token IDs and positive prices.
    /// The Founder token cannot be included in the catalog.
    /// The shop must separately receive the appropriate asset minting permissions.
    /// @param assetsAddress The address of the deployed RaiataAssets contract.
    /// @param oracleAddress The address of the deployed RaiataOracle contract.
    /// @param treasuryAddress The permanent address receiving withdrawn funds.
    /// @param toleranceBps The accepted payment deviation in basis points.
    /// @param initialProducts The initial and permanent product catalog.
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
    /// @notice Returns all product IDs configured in the shop catalog.
    /// @dev Includes both enabled and disabled products, in their deployment order.
    /// @return The array of configured product token IDs.
    function getProductIds() external view returns (uint256[] memory) {
        return productIds;
    }
    /// @notice Returns the configuration of a specified product.
    /// @dev Reverts if the product does not exist in the catalog.
    /// @param tokenId The ID of the requested product.
    /// @return The product configuration, including its price and availability.
    function getProduct(uint256 tokenId) public view returns (Product memory) {
        if (!products[tokenId].exists) revert ProductNotFound(tokenId);
        return products[tokenId];
    }
    /// @notice Returns the current purchase price for a given product and quantity.
    /// @dev The price is converted from USD cents to Wei using the oracle.
    /// Price estimation remains available while the shop is paused or the product is disabled.
    /// The returned price may change before the purchase transaction is executed.
    /// @param tokenId The ID of the requested product.
    /// @param quantity The number of units to purchase.
    /// @return The current total purchase price in Wei.
    function getPrice(
        uint256 tokenId,
        uint256 quantity
    ) external view returns (uint256) {
        Product memory product = getProduct(tokenId);
        return _calculatePrice(product.priceUsdCents, quantity);
    }
    /// @dev Calculates the total USD price and converts it into Wei through the oracle.
    /// Rejects zero quantities and prevents multiplication overflow.
    /// Assumes that the unit price has already been validated during deployment.
    /// Oracle validation and rounding rules are delegated to RaiataOracle.
    /// @param unitPrice The price of one product unit in USD cents.
    /// @param quantity The requested number of units.
    /// @return The calculated total price in Wei.
    function _calculatePrice(
        uint256 unitPrice,
        uint256 quantity
    ) private view returns (uint256) {
        if (quantity == 0) revert InvalidQuantity();
        if (quantity > type(uint256).max / unitPrice) revert PriceOverflow();
        return oracle.usdToWei(unitPrice * quantity);
    }
    /// @notice Purchases a specified quantity of an enabled product using ETH.
    /// @dev Requires the shop to be unpaused and the payment deviation to remain
    /// within the configured tolerance, in either direction.
    /// The full payment is retained by the shop without any excess payment refund.
    /// Asset supply limits and minting permissions are enforced by RaiataAssets.
    /// The transaction is atomic and protected by ReentrancyGuard.
    /// @param tokenId The ID of the product to purchase.
    /// @param quantity The number of units to purchase.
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
    /// @notice Enables or disables purchases for an existing product.
    /// @dev Restricted to Founder token holders.
    /// Does not modify the product price or remove it from the catalog.
    /// Can be called while the shop is paused.
    /// @param tokenId The ID of the product to update.
    /// @param enabled The new availability status.
    function setProductEnabled(
        uint256 tokenId,
        bool enabled
    ) external onlyFounder {
        if (!products[tokenId].exists) revert ProductNotFound(tokenId);
        products[tokenId].enabled = enabled;
        emit ProductEnabledUpdated(tokenId, enabled);
    }
    /// @notice Temporarily suspends all purchases.
    /// @dev Restricted to Founder token holders.
    /// Does not prevent price estimation, product administration or withdrawals.
    function pause() external onlyFounder {
        _pause();
    }
    /// @notice Resumes purchases for enabled products.
    /// @dev Restricted to Founder token holders.
    /// Does not modify individual product availability.
    function unpause() external onlyFounder {
        _unpause();
    }
    /// @notice Transfers the entire shop ETH balance to the configured treasury.
    /// @dev Restricted to Founder token holders and protected by ReentrancyGuard.
    /// The caller cannot select or modify the withdrawal destination.
    /// Withdrawals remain available while the shop is paused.
    /// Reverts if the shop balance is empty or the ETH transfer fails.
    function withdraw() external onlyFounder nonReentrant {
        uint256 amount = address(this).balance;
        if (amount == 0) revert EmptyBalance();
        (bool success, ) = treasury.call{value: amount}("");
        if (!success) revert WithdrawalFailed();
        emit Withdrawal(msg.sender, treasury, amount);
    }
}
