// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ERC1155Supply} from "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
/// @title RaiataAssets
/// @author Renald GRANDJEAN
/// @notice Manages ERC-1155 assets independently of pricing and sales.
contract RaiataAssets is ERC1155Supply, AccessControl {
    bytes32 public constant CREATOR_ROLE = keccak256("CREATOR_ROLE");
    /// @dev maxSupply is zero for unlimited issuance; totalMinted is historical.
    struct Asset {
        bool exists;
        uint256 maxSupply;
        uint256 totalMinted;
        string uri;
    }
    mapping(uint256 => Asset) private assets;
    error InvalidAdmin();
    error AssetAlreadyExists(uint256 tokenId);
    error AssetNotFound(uint256 tokenId);
    error InvalidQuantity();
    error InvalidURI();
    error MaxSupplyExceeded(
        uint256 tokenId,
        uint256 requested,
        uint256 remaining
    );
    /// @notice Emitted when an asset type is registered.
    event AssetCreated(
        uint256 indexed tokenId,
        uint256 maxSupply,
        string metadataURI
    );
    /// @notice Grants administration and creation roles to admin, not automatically to the deployer.
    constructor(address admin) ERC1155("") {
        if (admin == address(0)) revert InvalidAdmin();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(CREATOR_ROLE, admin);
    }
    /// @notice Registers an asset without minting; its cap and URI are immutable.
    /// @dev A zero cap allows unlimited issuance.
    function createAsset(
        uint256 tokenId,
        uint256 maxSupply,
        string calldata metadataURI
    ) external onlyRole(CREATOR_ROLE) {
        if (assets[tokenId].exists) revert AssetAlreadyExists(tokenId);
        if (bytes(metadataURI).length == 0) revert InvalidURI();
        assets[tokenId] = Asset(true, maxSupply, 0, metadataURI);
        emit AssetCreated(tokenId, maxSupply, metadataURI);
        emit URI(metadataURI, tokenId);
    }
    /// @notice Derives a deterministic minting role for each token ID.
    function getMinterRole(uint256 tokenId) public pure returns (bytes32) {
        return keccak256(abi.encode("MINTER_ROLE", tokenId));
    }
    /// @notice Mints units within the historical supply cap.
    /// @dev Updates totalMinted before the receiver callback.
    function mint(
        address to,
        uint256 tokenId,
        uint256 quantity
    ) external onlyRole(getMinterRole(tokenId)) {
        Asset storage asset = assets[tokenId];
        if (!asset.exists) revert AssetNotFound(tokenId);
        if (quantity == 0) revert InvalidQuantity();
        if (asset.maxSupply != 0) {
            uint256 remaining = asset.maxSupply - asset.totalMinted;
            if (quantity > remaining)
                revert MaxSupplyExceeded(tokenId, quantity, remaining);
        }
        asset.totalMinted += quantity;
        _mint(to, tokenId, quantity, "");
    }
    /// @notice Burns the caller's tokens without restoring minting capacity.
    function burn(uint256 tokenId, uint256 quantity) external {
        if (!assets[tokenId].exists) revert AssetNotFound(tokenId);
        if (quantity == 0) revert InvalidQuantity();
        _burn(msg.sender, tokenId, quantity);
    }
    /// @notice Returns the registered asset configuration and historical issuance.
    function getAsset(uint256 tokenId) external view returns (Asset memory) {
        if (!assets[tokenId].exists) revert AssetNotFound(tokenId);
        return assets[tokenId];
    }
    /// @notice Checks registration, independently of circulating supply.
    function assetExists(uint256 tokenId) external view returns (bool) {
        return assets[tokenId].exists;
    }
    /// @notice Returns the immutable metadata URI, or an empty string if unregistered.
    function uri(uint256 tokenId) public view override returns (string memory) {
        return assets[tokenId].uri;
    }
    /// @notice Combines ERC1155 and AccessControl interface detection.
    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC1155, AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
