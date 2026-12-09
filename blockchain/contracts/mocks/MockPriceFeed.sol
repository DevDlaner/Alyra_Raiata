// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {AggregatorV3Interface} from "../interfaces/AggregatorV3Interface.sol";
/// @title MockPriceFeed
/// @author Renald GRANDJEAN
/// @notice Simulates a Chainlink-compatible ETH/USD price feed for testing purposes.
/// @dev Allows arbitrary prices, timestamps and simulated feed failures.
/// @dev Intentionally omits access control and price validation to support negative test scenarios.
/// @dev Does not maintain historical round data.
/// @dev Intended exclusively for testing and local development. Must not be used in production.
contract MockPriceFeed is AggregatorV3Interface {
    /// @notice Number of decimals used to represent simulated prices.
    uint8 public immutable override decimals;
    /// @notice Human-readable description of the simulated price feed.
    string public constant override description = "Mock ETH/USD";
    /// @notice Version number of the mock aggregator.
    uint256 public constant override version = 1;
    /// @dev Current simulated raw price, which may intentionally be zero or negative.
    int256 private answer;
    /// @dev Simulated timestamp of the last price update, expressed in seconds.
    uint256 private updatedAt;
    /// @dev Current simulated round identifier, incremented after each price update.
    uint80 private roundId;
    /// @dev Indicates whether latest round data requests should revert.
    bool private unavailable;
    /// @notice Thrown when the latest round data is requested while the feed is unavailable.
    error FeedUnavailable();
    /// @notice Initializes the mock price feed.
    /// @dev Accepts arbitrary decimal precision and initial prices to support edge case testing.
    /// @dev Initializes the update timestamp to the current block timestamp and the round identifier to one.
    /// @param feedDecimals Number of decimals used by the simulated feed.
    /// @param initialPrice Initial raw price returned by the simulated feed.
    constructor(uint8 feedDecimals, int256 initialPrice) {
        decimals = feedDecimals;
        answer = initialPrice;
        updatedAt = block.timestamp;
        roundId = 1;
    }
    /// @notice Updates the simulated price and its associated timestamp.
    /// @dev Intentionally performs no access control or input validation.
    /// @dev Supports invalid prices, stale timestamps and future timestamps for negative testing.
    /// @dev Increments the current round identifier after each update.
    /// @param newPrice New raw price to be returned by the feed.
    /// @param timestamp Simulated update timestamp, expressed in seconds.
    function setPrice(int256 newPrice, uint256 timestamp) external {
        answer = newPrice;
        updatedAt = timestamp;
        roundId++;
    }
    /// @notice Returns simulated data for a requested round.
    /// @dev Does not maintain historical data and always returns the current simulated answer.
    /// @dev Uses the current update timestamp for both the round start and update timestamps.
    /// @dev This function is not affected by the simulated feed availability status.
    /// @param requestedRoundId Round identifier requested by the caller.
    /// @return Requested round identifier.
    /// @return Current simulated raw price.
    /// @return Simulated round start timestamp.
    /// @return Simulated price update timestamp.
    /// @return Current simulated round identifier.
    function getRoundData(
        uint80 requestedRoundId
    )
        external
        view
        override
        returns (uint80, int256, uint256, uint256, uint80)
    {
        return (requestedRoundId, answer, updatedAt, updatedAt, roundId);
    }
    /// @notice Returns the latest simulated price data.
    /// @dev Reverts with FeedUnavailable when simulated unavailability is enabled.
    /// @dev Uses the current update timestamp for both the round start and update timestamps.
    /// @return Current simulated round identifier.
    /// @return Current simulated raw price.
    /// @return Simulated round start timestamp.
    /// @return Simulated price update timestamp.
    /// @return Current simulated round identifier.
    function latestRoundData()
        external
        view
        override
        returns (uint80, int256, uint256, uint256, uint80)
    {
        if (unavailable) revert FeedUnavailable();
        return (roundId, answer, updatedAt, updatedAt, roundId);
    }
    /// @notice Enables or disables simulated feed unavailability.
    /// @dev Intentionally performs no access control.
    /// @dev Only affects requests made through latestRoundData.
    /// @param value True to simulate feed unavailability, false to restore availability.
    function setUnavailable(bool value) external {
        unavailable = value;
    }
}
