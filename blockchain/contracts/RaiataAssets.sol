// SPDX-License-Identifier: MIT
pragma solidity 0.8.39;
import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ERC1155Supply} from "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
/**
 * @title RaiataAssets
 * @notice Generic ERC-1155 asset management contract.
 * @dev Supports limited and unlimited issuance, immutable supply caps,
 * token-specific minting permissions and voluntary token burning.
 * Independent of pricing, commercial operations and governance logic.
 */
contract RaiataAssets is ERC1155Supply, AccessControl {
    /// @notice Role required to register new asset types.
    bytes32 public constant CREATOR_ROLE = keccak256("CREATOR_ROLE");
    /// @dev Stores the permanent configuration and historical issuance of an asset.
    struct Asset {
        bool exists;
        uint256 maxSupply;
        uint256 totalMinted;
        string uri;
    }
    /// @dev Asset registry indexed by token identifier.
    mapping(uint256 => Asset) private assets;
    /// @dev The administrator address cannot be the zero address.
    error InvalidAdmin();
    /// @dev The specified token identifier is already registered.
    error AssetAlreadyExists(uint256 tokenId);
    /// @dev The specified token identifier is not registered.
    error AssetNotFound(uint256 tokenId);
    /// @dev The requested quantity must be greater than zero.
    error InvalidQuantity();
    /// @dev The metadata URI cannot be empty.
    error InvalidURI();
    /// @dev The requested quantity exceeds the remaining issuance capacity.
    error MaxSupplyExceeded(
        uint256 tokenId,
        uint256 requested,
        uint256 remaining
    );
    /**
     * @notice Emitted when a new asset type is registered.
     * @param tokenId Identifier of the registered asset.
     * @param maxSupply Maximum historical issuance, or zero for unlimited issuance.
     * @param metadataURI Metadata URI associated with the asset.
     */
    event AssetCreated(
        uint256 indexed tokenId,
        uint256 maxSupply,
        string metadataURI
    );
    /**
     * @notice Initializes the contract with a designated administrator.
     * @dev The administrator receives administration and creation roles.
     * The deployer receives no automatic permissions.
     * Minting permissions must be granted separately for each asset.
     * @param admin Address receiving the initial administrative roles.
     */
    constructor(address admin) ERC1155("") {
        if (admin == address(0)) revert InvalidAdmin();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(CREATOR_ROLE, admin);
    }
    /**
     * @notice Registers a new asset type without minting any tokens.
     * @dev Requires CREATOR_ROLE. The identifier must be unused.
     * The supply cap and metadata URI cannot be modified after registration.
     * A supply cap of zero represents unlimited issuance.
     * @param tokenId Unique identifier of the new asset.
     * @param maxSupply Maximum historical issuance, or zero for unlimited issuance.
     * @param metadataURI Non-empty URI pointing to the asset metadata.
     */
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
    /**
     * @notice Returns the minting role associated with a token identifier.
     * @dev Uses deterministic hashing to isolate minting permissions by asset.
     * The role can be derived even if the asset is not yet registered.
     * @param tokenId Identifier of the asset.
     * @return Role identifier associated with the specified token.
     */
    function getMinterRole(uint256 tokenId) public pure returns (bytes32) {
        return keccak256(abi.encode("MINTER_ROLE", tokenId));
    }
    /**
     * @notice Mints new units of an existing asset.
     * @dev Requires the token-specific minter role.
     * Historical issuance cannot exceed the configured supply cap.
     * Historical issuance is updated before the potential receiver callback.
     * @param to Address receiving the minted tokens.
     * @param tokenId Identifier of the asset.
     * @param quantity Number of units to mint.
     */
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
    /**
     * @notice Permanently destroys tokens owned by the caller.
     * @dev Burning decreases circulating supply but not historical issuance.
     * Burning does not restore minting capacity for limited assets.
     * Asset registration and metadata are preserved.
     * @param tokenId Identifier of the asset.
     * @param quantity Number of units to burn.
     */
    function burn(uint256 tokenId, uint256 quantity) external {
        if (!assets[tokenId].exists) revert AssetNotFound(tokenId);
        if (quantity == 0) revert InvalidQuantity();
        _burn(msg.sender, tokenId, quantity);
    }
    /**
     * @notice Returns the configuration and historical issuance of an asset.
     * @dev Reverts if the asset is not registered.
     * Circulating supply is provided separately by ERC1155Supply.
     * @param tokenId Identifier of the asset.
     * @return Asset configuration and historical issuance data.
     */
    function getAsset(uint256 tokenId) external view returns (Asset memory) {
        if (!assets[tokenId].exists) revert AssetNotFound(tokenId);
        return assets[tokenId];
    }
    /**
     * @notice Indicates whether an asset type has been registered.
     * @dev Unlike ERC1155Supply.exists(), registration does not depend
     * on the existence of circulating tokens.
     * @param tokenId Identifier of the asset.
     * @return True if the asset is registered, otherwise false.
     */
    function assetExists(uint256 tokenId) external view returns (bool) {
        return assets[tokenId].exists;
    }
    /**
     * @notice Returns the metadata URI of an asset.
     * @dev Returns an empty string for unregistered assets.
     * The URI is immutable after asset registration.
     * @param tokenId Identifier of the asset.
     * @return Metadata URI associated with the asset.
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        return assets[tokenId].uri;
    }
    /**
     * @notice Indicates whether the contract supports a specified interface.
     * @dev Combines interface detection from ERC1155 and AccessControl.
     * @param interfaceId Identifier of the interface.
     * @return True if the interface is supported, otherwise false.
     */
    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC1155, AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
