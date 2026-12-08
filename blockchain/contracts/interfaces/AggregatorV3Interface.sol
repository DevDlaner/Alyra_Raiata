// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
/// @title AggregatorV3Interface
/// @notice Provides a standard interface for interacting with Chainlink-compatible price feeds.
/// @dev Declares the external functions required to communicate with an existing aggregator.
/// @dev Contains no implementation and avoids importing the complete Chainlink dependency package.
interface AggregatorV3Interface {
    /// @notice Returns the number of decimals used to represent feed answers.
    /// @return Number of decimal places.
    function decimals() external view returns (uint8);
    /// @notice Returns a human-readable description of the price feed.
    /// @return Description of the feed.
    function description() external view returns (string memory);
    /// @notice Returns the version of the underlying aggregator implementation.
    /// @return Aggregator version number.
    function version() external view returns (uint256);
    /// @notice Retrieves data associated with a specific round.
    /// @param roundId Identifier of the requested round.
    /// @return Identifier of the returned round.
    /// @return Raw answer provided by the aggregator.
    /// @return Timestamp at which the round started.
    /// @return Timestamp at which the answer was last updated.
    /// @return Identifier of the round in which the answer was computed.
    function getRoundData(
        uint80 roundId
    ) external view returns (uint80, int256, uint256, uint256, uint80);
    /// @notice Retrieves the latest available round data.
    /// @return Identifier of the latest round.
    /// @return Latest raw answer provided by the aggregator.
    /// @return Timestamp at which the round started.
    /// @return Timestamp at which the answer was last updated.
    /// @return Identifier of the round in which the answer was computed.
    function latestRoundData()
        external
        view
        returns (uint80, int256, uint256, uint256, uint80);
}
