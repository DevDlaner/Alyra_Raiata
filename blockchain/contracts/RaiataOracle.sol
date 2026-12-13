// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {AggregatorV3Interface} from "./interfaces/AggregatorV3Interface.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
/// @title RaiataOracle
/// @author Renald GRANDJEAN
/// @notice Validates ETH/USD prices and converts USD cents to wei.
contract RaiataOracle {
    AggregatorV3Interface public immutable priceFeed;
    IERC1155 public immutable assets;
    /// @notice Maximum price age in seconds.
    uint256 public immutable maxPriceAge;
    uint256 public constant FOUNDER_TOKEN_ID = 0;
    /// @notice Minimum ETH price in whole USD.
    uint256 public minEthPrice;
    /// @notice Maximum ETH price in whole USD.
    uint256 public maxEthPrice;
    bool public priceBoundsEnabled;
    error InvalidPriceFeed();
    error InvalidAssetsContract();
    error InvalidMaxPriceAge();
    error InvalidPrice(int256 price);
    error InvalidTimestamp(uint256 updatedAt);
    error StalePrice(uint256 updatedAt, uint256 currentTimestamp);
    error UnsupportedDecimals(uint8 decimals);
    error InvalidPriceBounds(uint256 minPrice, uint256 maxPrice);
    error PriceOutOfRange(uint256 price, uint8 decimals);
    error NotFounder();
    /// @notice Records the previous and new price bounds configuration.
    event PriceBoundsUpdated(
        uint256 oldMinPrice,
        uint256 oldMaxPrice,
        bool oldEnabled,
        uint256 newMinPrice,
        uint256 newMaxPrice,
        bool newEnabled
    );
    /// @notice Initializes immutable dependencies, maximum price age and price bounds.
    /// @dev Address checks verify code presence, not contract compatibility.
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
    /// @notice Allows any Founder holder to update the optional ETH price bounds.
    /// @dev Mandatory price validation remains active when bounds are disabled.
    function setPriceBounds(
        uint256 minPrice,
        uint256 maxPrice,
        bool enabled
    ) external {
        if (assets.balanceOf(msg.sender, FOUNDER_TOKEN_ID) == 0)
            revert NotFounder();
        _setPriceBounds(minPrice, maxPrice, enabled);
    }
    /// @dev Requires valid bounds even when bounds validation is disabled.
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
    /// @notice Returns the latest validated ETH/USD price, precision and update timestamp.
    /// @dev Rejects invalid, stale or out-of-range data; no fallback price is used.
    /// @dev Division-based bounds checks avoid overflow when scaling limits.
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
    /// @notice Converts USD cents to wei using the validated ETH/USD price.
    /// @dev Uses full-precision mulDiv and rounds up.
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
