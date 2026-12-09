// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
/// @title MockTreasury
/// @author Renald Grandjean
/// @notice Simulates a treasury that can accept or reject ETH transfers.
/// @dev Used exclusively for testing withdrawal behavior and failure handling.
contract MockTreasury {
    /// @dev Indicates whether incoming ETH transfers should be rejected.
    bool private rejectingPayments;
    /// @notice Raised when an incoming ETH transfer is intentionally rejected.
    error PaymentRejected();
    /// @notice Configures whether incoming ETH transfers are accepted or rejected.
    /// @dev Intentionally unrestricted to simplify test configuration.
    /// @param value True to reject payments, false to accept them.
    function setRejectingPayments(bool value) external {
        rejectingPayments = value;
    }
    /// @notice Receives ETH when payment rejection is disabled.
    /// @dev Reverts with PaymentRejected when payment rejection is enabled.
    receive() external payable {
        if (rejectingPayments) revert PaymentRejected();
    }
}
