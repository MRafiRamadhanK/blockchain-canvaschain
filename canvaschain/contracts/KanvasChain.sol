// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title KanvasChain
/// @notice Proof of Existence & verifikasi keaslian file karya lukis.
/// @dev Kontrak mencatat hash SHA-256 file, CID IPFS, metadata, wallet pendaftar,
///      dan waktu blok. Kontrak TIDAK membuktikan pendaftar adalah pembuat asli
///      dan tidak mengelola hak cipta maupun royalti (lihat PRD v1.2 bagian 1.7).
contract KanvasChain {
    // ---------------------------------------------------------------------
    // Konstanta validasi (PRD v1.2 bagian 2.4)
    // ---------------------------------------------------------------------
    uint256 public constant MAX_TITLE_LENGTH = 150;
    uint256 public constant MAX_ARTIST_LENGTH = 100;
    uint256 public constant MAX_MEDIUM_LENGTH = 100;
    uint256 public constant MAX_CID_LENGTH = 128;
    uint16 public constant MAX_YEAR = 9999;

    // ---------------------------------------------------------------------
    // Custom errors
    // ---------------------------------------------------------------------
    error InvalidImageHash();
    error ArtworkAlreadyRegistered(bytes32 imageHash);
    error EmptyField(string fieldName);
    error FieldTooLong(string fieldName, uint256 maxLength);
    error InvalidYear(uint16 yearCreated);

    // ---------------------------------------------------------------------
    // Struktur data (storage packing: owner + yearCreated + timestamp = 1 slot)
    // ---------------------------------------------------------------------
    struct Artwork {
        bytes32 imageHash; // slot 0
        address owner; // slot 1 (20 byte)
        uint16 yearCreated; // slot 1 (2 byte)
        uint64 timestamp; // slot 1 (8 byte)
        string ipfsCid;
        string title;
        string artistName;
        string medium;
    }

    mapping(bytes32 => Artwork) public artworks;
    bytes32[] public artworkHashes;

    event ArtworkRegistered(
        bytes32 indexed imageHash,
        string ipfsCid,
        string title,
        string artistName,
        string medium,
        uint16 yearCreated,
        address indexed owner,
        uint64 timestamp
    );

    // ---------------------------------------------------------------------
    // Write
    // ---------------------------------------------------------------------

    /// @notice Mendaftarkan bukti keberadaan sebuah file karya.
    /// @param _imageHash Hash SHA-256 file asli (dihitung di browser).
    /// @param _ipfsCid CID hasil upload ke Pinata IPFS.
    function registerArtwork(
        bytes32 _imageHash,
        string calldata _ipfsCid,
        string calldata _title,
        string calldata _artistName,
        string calldata _medium,
        uint16 _yearCreated
    ) external {
        if (_imageHash == bytes32(0)) revert InvalidImageHash();
        if (artworks[_imageHash].timestamp != 0) {
            revert ArtworkAlreadyRegistered(_imageHash);
        }

        _checkField(_ipfsCid, "ipfsCid", MAX_CID_LENGTH);
        _checkField(_title, "title", MAX_TITLE_LENGTH);
        _checkField(_artistName, "artistName", MAX_ARTIST_LENGTH);
        _checkField(_medium, "medium", MAX_MEDIUM_LENGTH);

        if (_yearCreated == 0 || _yearCreated > MAX_YEAR) {
            revert InvalidYear(_yearCreated);
        }

        uint64 nowTs = uint64(block.timestamp);

        artworks[_imageHash] = Artwork({
            imageHash: _imageHash,
            owner: msg.sender,
            yearCreated: _yearCreated,
            timestamp: nowTs,
            ipfsCid: _ipfsCid,
            title: _title,
            artistName: _artistName,
            medium: _medium
        });
        artworkHashes.push(_imageHash);

        emit ArtworkRegistered(
            _imageHash,
            _ipfsCid,
            _title,
            _artistName,
            _medium,
            _yearCreated,
            msg.sender,
            nowTs
        );
    }

    // ---------------------------------------------------------------------
    // Read (view, 0 gas dari client)
    // ---------------------------------------------------------------------

    /// @notice Cek apakah hash file sudah terdaftar.
    /// @return exists true jika terdaftar.
    /// @return artwork data karya (kosong jika belum terdaftar).
    function verifyArtwork(bytes32 _imageHash)
        external
        view
        returns (bool exists, Artwork memory artwork)
    {
        artwork = artworks[_imageHash];
        exists = artwork.timestamp != 0;
    }

    /// @notice Semua karya, urut dari yang paling lama ke yang terbaru.
    function getAllArtworks() external view returns (Artwork[] memory list) {
        uint256 total = artworkHashes.length;
        list = new Artwork[](total);
        for (uint256 i = 0; i < total; i++) {
            list[i] = artworks[artworkHashes[i]];
        }
    }

    /// @notice Jumlah karya terdaftar.
    function getArtworkCount() external view returns (uint256) {
        return artworkHashes.length;
    }

    /// @notice Potongan daftar karya untuk pagination.
    /// @dev Mengembalikan array kosong jika _offset >= jumlah karya atau _limit == 0.
    function getArtworks(uint256 _offset, uint256 _limit)
        external
        view
        returns (Artwork[] memory list)
    {
        uint256 total = artworkHashes.length;
        if (_offset >= total || _limit == 0) {
            return new Artwork[](0);
        }

        // Hindari overflow saat _limit sangat besar.
        uint256 end = _limit > total - _offset ? total : _offset + _limit;

        list = new Artwork[](end - _offset);
        for (uint256 i = _offset; i < end; i++) {
            list[i - _offset] = artworks[artworkHashes[i]];
        }
    }

    // ---------------------------------------------------------------------
    // Internal
    // ---------------------------------------------------------------------

    function _checkField(
        string calldata value,
        string memory fieldName,
        uint256 maxLength
    ) private pure {
        uint256 len = bytes(value).length;
        if (len == 0) revert EmptyField(fieldName);
        if (len > maxLength) revert FieldTooLong(fieldName, maxLength);
    }
}
