// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {AggregatorV3Interface} from "./interfaces/AggregatorV3Interface.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
/// @title RaiataOracle
/// @author Rénald GRANDJEAN
/// @notice Provides validated ETH/USD prices and converts USD amounts into wei.
/// @dev Uses a Chainlink-compatible price feed with mandatory data validation and optional configurable price bounds.
/// @dev Price bounds can be managed independently by any holder of a Founder token.
/// @dev Collective governance is outside the scope of the current implementation.
contract RaiataOracle {
    /// @notice External price feed used to retrieve ETH/USD prices.
    AggregatorV3Interface public immutable priceFeed;
    /// @notice ERC1155 contract used to verify Founder ownership.
    IERC1155 public immutable assets;
    /// @notice Maximum acceptable age of price data, expressed in seconds.
    uint256 public immutable maxPriceAge;
    /// @notice ERC1155 token ID associated with Founder administration rights.
    uint256 public constant FOUNDER_TOKEN_ID = 0;
    /// @notice Minimum accepted ETH price, expressed in whole USD.
    uint256 public minEthPrice;
    /// @notice Maximum accepted ETH price, expressed in whole USD.
    uint256 public maxEthPrice;
    /// @notice Indicates whether the optional price bounds validation is enabled.
    bool public priceBoundsEnabled;
    /// @notice Thrown when the supplied price feed address contains no contract code.
    error InvalidPriceFeed();
    /// @notice Thrown when the supplied assets address contains no contract code.
    error InvalidAssetsContract();
    /// @notice Thrown when the maximum acceptable price age is zero.
    error InvalidMaxPriceAge();
    /// @notice Thrown when the price returned by the feed is zero or negative.
    /// @param price Invalid raw price returned by the feed.
    error InvalidPrice(int256 price);
    /// @notice Thrown when the price timestamp is zero or in the future.
    /// @param updatedAt Invalid price update timestamp.
    error InvalidTimestamp(uint256 updatedAt);
    /// @notice Thrown when the price data exceeds the maximum acceptable age.
    /// @param updatedAt Timestamp of the last price update.
    /// @param currentTimestamp Current block timestamp.
    error StalePrice(uint256 updatedAt, uint256 currentTimestamp);
    /// @notice Thrown when the price feed uses more than 18 decimals.
    /// @param decimals Unsupported number of decimals.
    error UnsupportedDecimals(uint8 decimals);
    /// @notice Thrown when the minimum price is zero or the maximum price is not greater than the minimum.
    /// @param minPrice Invalid minimum price in whole USD.
    /// @param maxPrice Invalid maximum price in whole USD.
    error InvalidPriceBounds(uint256 minPrice, uint256 maxPrice);
    /// @notice Thrown when the price is outside the configured bounds while bounds validation is enabled.
    /// @param price Raw price returned by the feed.
    /// @param decimals Number of decimals used by the feed.
    error PriceOutOfRange(uint256 price, uint8 decimals);
    /// @notice Thrown when the caller does not own a Founder token.
    error NotFounder();
    /// @notice Emitted when the price bounds configuration is initialized or updated.
    /// @param oldMinPrice Previous minimum price in whole USD.
    /// @param oldMaxPrice Previous maximum price in whole USD.
    /// @param oldEnabled Previous bounds validation status.
    /// @param newMinPrice New minimum price in whole USD.
    /// @param newMaxPrice New maximum price in whole USD.
    /// @param newEnabled New bounds validation status.
    event PriceBoundsUpdated(
        uint256 oldMinPrice,
        uint256 oldMaxPrice,
        bool oldEnabled,
        uint256 newMinPrice,
        uint256 newMaxPrice,
        bool newEnabled
    );
    /// @notice Initializes the oracle and its price validation configuration.
    /// @dev The price feed, assets contract and maximum price age cannot be changed after deployment.
    /// @dev Contract code existence is checked, but the correctness of the supplied contract addresses must be verified before deployment.
    /// @param feedAddress Address of the Chainlink-compatible ETH/USD price feed.
    /// @param maxAge Maximum acceptable price age in seconds.
    /// @param assetsAddress Address of the ERC1155 assets contract.
    /// @param minPrice Initial minimum ETH price in whole USD.
    /// @param maxPrice Initial maximum ETH price in whole USD.
    /// @param enabled Initial price bounds validation status.
    constructor(
        address feedAddress,
        uint256 maxAge,
        address assetsAddress,
        uint256 minPrice,
        uint256 maxPrice,
        bool enabled
    ) {
        if (feedAddress.code.length == 0) revert InvalidPriceFeed();
        if (assetsAddress.code.length == 0) revert InvalidAssetsContract();
        if (maxAge == 0) revert InvalidMaxPriceAge();
        priceFeed = AggregatorV3Interface(feedAddress);
        assets = IERC1155(assetsAddress);
        maxPriceAge = maxAge;
        _setPriceBounds(minPrice, maxPrice, enabled);
    }
    /// @notice Updates the accepted ETH price bounds and their activation status.
    /// @dev Only callers currently holding at least one Founder token can perform this operation.
    /// @dev Administration rights follow token ownership and are lost when the caller no longer holds any Founder tokens.
    /// @dev Any Founder can perform this operation independently without collective approval.
    /// @dev Disabling price bounds does not disable mandatory price data validation.
    /// @param minPrice New minimum ETH price in whole USD.
    /// @param maxPrice New maximum ETH price in whole USD.
    /// @param enabled Indicates whether price bounds validation should be enabled.
    function setPriceBounds(
        uint256 minPrice,
        uint256 maxPrice,
        bool enabled
    ) external {
        if (assets.balanceOf(msg.sender, FOUNDER_TOKEN_ID) == 0)
            revert NotFounder();
        _setPriceBounds(minPrice, maxPrice, enabled);
    }
    /// @notice Validates and applies a new price bounds configuration.
    /// @dev Shared by the constructor and the external configuration function.
    /// @dev Valid bounds are required even when bounds validation is disabled.
    /// @dev Emits the previous and new configuration for on-chain traceability.
    /// @param minPrice Minimum ETH price in whole USD.
    /// @param maxPrice Maximum ETH price in whole USD.
    /// @param enabled Price bounds validation status.
    function _setPriceBounds(
        uint256 minPrice,
        uint256 maxPrice,
        bool enabled
    ) private {
        if (minPrice == 0 || maxPrice <= minPrice)
            revert InvalidPriceBounds(minPrice, maxPrice);
        emit PriceBoundsUpdated(
            minEthPrice,
            maxEthPrice,
            priceBoundsEnabled,
            minPrice,
            maxPrice,
            enabled
        );
        minEthPrice = minPrice;
        maxEthPrice = maxPrice;
        priceBoundsEnabled = enabled;
    }
    /// @notice Retrieves and validates the latest ETH/USD price.
    /// @dev Rejects non-positive prices, invalid timestamps, stale data and unsupported decimal precision.
    /// @dev When enabled, price bounds validation rejects prices outside the configured inclusive range.
    /// @dev Rounds down for the lower bound comparison and up for the upper bound comparison to preserve exact boundary validation.
    /// @dev Division-based comparisons avoid potential overflow when scaling configured price bounds.
    /// @dev The original price and precision are preserved without rounding or normalization.
    /// @dev External price feed failures propagate to the caller. No fallback price is used.
    /// @return price Validated raw ETH/USD price returned by the feed.
    /// @return decimals Number of decimals used by the price feed.
    /// @return updatedAt Unix timestamp of the last price update, expressed in seconds.
    function getEthPrice()
        public
        view
        returns (uint256 price, uint8 decimals, uint256 updatedAt)
    {
        (, int256 answer, , uint256 timestamp, ) = priceFeed.latestRoundData();
        if (answer <= 0) revert InvalidPrice(answer);
        if (timestamp == 0 || timestamp > block.timestamp)
            revert InvalidTimestamp(timestamp);
        if (block.timestamp - timestamp > maxPriceAge)
            revert StalePrice(timestamp, block.timestamp);
        decimals = priceFeed.decimals();
        if (decimals > 18) revert UnsupportedDecimals(decimals);
        price = uint256(answer);
        if (priceBoundsEnabled) {
            uint256 unit = 10 ** uint256(decimals);
            if (
                price / unit < minEthPrice ||
                Math.ceilDiv(price, unit) > maxEthPrice
            ) revert PriceOutOfRange(price, decimals);
        }
        return (price, decimals, timestamp);
    }
    /// @notice Converts an amount expressed in USD cents into its equivalent value in wei.
    /// @dev Uses the latest validated ETH/USD price.
    /// @dev Conversion formula: usdCents * 10^(16 + decimals) / price.
    /// @dev Uses full-precision multiplication and division to avoid intermediate uint256 overflow.
    /// @dev Rounds upwards to ensure the calculated payment is never below the exact converted amount.
    /// @dev Reverts if the final rounded result exceeds uint256 capacity or price validation fails.
    /// @param usdCents Amount expressed in USD cents, where 100 represents one USD.
    /// @return amountWei Equivalent ETH amount expressed in wei.
    function usdToWei(uint256 usdCents) external view returns (uint256) {
        (uint256 price, uint8 decimals, ) = getEthPrice();
        return
            Math.mulDiv(
                usdCents,
                10 ** (16 + uint256(decimals)),
                price,
                Math.Rounding.Ceil
            );
    }
}
