// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title Momo drand verifier (quicknet)
/// @notice Checks a public drand quicknet round signature on chain and returns its randomness.
/// drand quicknet (League of Entropy): bls-unchained-g1-rfc9380, signature on G1, public key on G2.
/// - Input: the round number and drand's own 48-byte compressed signature, exactly as drand publishes it.
/// - Output: (true, sha256(signature)) when the signature is valid for that round, else (false, 0).
///   sha256(signature) is the "randomness" value drand itself publishes for the round.
/// No owner, no state, nothing can be changed. Uses the EIP-2537 BLS12-381 precompiles.
contract MomoDrandVerifier {
    // BLS12-381 base field modulus p (48 bytes)
    bytes internal constant P = hex"1a0111ea397fe69a4b1ba7b6434bacd764774b84f38512bf6730d2a0f6b0f6241eabfffeb153ffffb9feffffffffaaab";
    // (p + 1) / 4, for square roots
    bytes internal constant SQRT_EXP = hex"0680447a8e5ff9a692c6e9ed90d2eb35d91dd2e13ce144afd9cc34a83dac3d8907aaffffac54ffffee7fbfffffffeaab";

    // drand quicknet public key (G2), EIP-2537 encoding: x.c0, x.c1, y.c0, y.c1 (64 bytes each)
    bytes internal constant PUBKEY =
        hex"000000000000000000000000000000000d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a0000000000000000000000000000000003cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d106451000000000000000000000000000000000e5db2b6bfbb01c867749cadffca88b36c24f3012ba09fc4d3022c5c37dce0f977d3adb5d183c7477c442b1f045152730000000000000000000000000000000001a714f2edb74119a2f2b0d5a7c75ba902d163700a61bc224ededd8e63aef7be1aaf8e93d7a9718b047ccddb3eb5d68b";
    // -G2 generator, same encoding
    bytes internal constant NEG_G2 =
        hex"00000000000000000000000000000000024aa2b2f08f0a91260805272dc51051c6e47ad4fa403b02b4510b647ae3d1770bac0326a805bbefd48056c8c121bdb80000000000000000000000000000000013e02b6052719f607dacd3a088274f65596bd0d09920b61ab5da61bbdc7f5049334cf11213945d57e5ac7d055d042b7e000000000000000000000000000000000d1b3cc2c7027888be51d9ef691d77bcb679afda66c73f17f9ee3837a55024f78c71363275a75d75d86bab79f74782aa0000000000000000000000000000000013fa4d4a0ad8b1ce186ed5061789213d993923066dddaf1040bc3ff59f825c78df74f2d75467e25e0f55f8a00fa030ed";

    bytes internal constant DST = "BLS_SIG_BLS12381G1_XMD:SHA-256_SSWU_RO_NUL_";

    address internal constant MODEXP = address(0x05);
    address internal constant G1ADD = address(0x0b);
    address internal constant PAIRING = address(0x0f);
    address internal constant MAP_FP_TO_G1 = address(0x10);

    /// @notice drand quicknet chain hash, for reference.
    bytes32 public constant CHAIN_HASH = 0x52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971;

    function randomnessIfValid(uint64 round, bytes calldata signature) external view returns (bool, bytes32) {
        if (signature.length != 48) return (false, bytes32(0));
        (bool ok, bytes memory sigPoint) = _decompress(signature);
        if (!ok) return (false, bytes32(0));
        (bool ok2, bytes memory h) = _hashToG1(abi.encodePacked(sha256(abi.encodePacked(round))));
        if (!ok2) return (false, bytes32(0));
        (bool ok3, bytes memory out) = PAIRING.staticcall(abi.encodePacked(sigPoint, NEG_G2, h, PUBKEY));
        if (!ok3 || out.length != 32 || uint256(bytes32(out)) != 1) return (false, bytes32(0));
        return (true, sha256(signature));
    }

    // ---------- G1 point from 48-byte compressed form ----------

    function _decompress(bytes calldata s) internal view returns (bool, bytes memory) {
        uint8 flags = uint8(s[0]);
        if (flags & 0x80 == 0) return (false, "");      // must be compressed
        if (flags & 0x40 != 0) return (false, "");      // infinity is not a valid signature
        bool largest = flags & 0x20 != 0;
        bytes memory x = s;                               // copy to memory
        x[0] = bytes1(flags & 0x1f);
        if (!_lt(x, P)) return (false, "");
        bytes memory x3 = _modexp(x, hex"03");
        bytes memory y2 = _mod(_add4(x3));
        bytes memory y = _modexp(y2, SQRT_EXP);
        if (keccak256(_modexp(y, hex"02")) != keccak256(y2)) return (false, ""); // not on the curve
        bytes memory ny = _sub(P, y);
        bool yIsLargest = _lt(ny, y);
        if (yIsLargest != largest) y = ny;
        return (true, abi.encodePacked(bytes16(0), x, bytes16(0), y));
    }

    // ---------- RFC 9380 hash_to_curve for G1 (SHA-256, SSWU) ----------

    function _hashToG1(bytes memory msg_) internal view returns (bool, bytes memory) {
        bytes memory dstPrime = abi.encodePacked(DST, uint8(DST.length));
        bytes32 b0 = sha256(abi.encodePacked(new bytes(64), msg_, uint16(128), uint8(0), dstPrime));
        bytes32 b1 = sha256(abi.encodePacked(b0, uint8(1), dstPrime));
        bytes32 b2 = sha256(abi.encodePacked(b0 ^ b1, uint8(2), dstPrime));
        bytes32 b3 = sha256(abi.encodePacked(b0 ^ b2, uint8(3), dstPrime));
        bytes32 b4 = sha256(abi.encodePacked(b0 ^ b3, uint8(4), dstPrime));
        bytes memory u0 = _mod(abi.encodePacked(b1, b2));
        bytes memory u1 = _mod(abi.encodePacked(b3, b4));
        (bool a, bytes memory q0) = MAP_FP_TO_G1.staticcall(abi.encodePacked(bytes16(0), u0));
        (bool b, bytes memory q1) = MAP_FP_TO_G1.staticcall(abi.encodePacked(bytes16(0), u1));
        if (!a || !b || q0.length != 128 || q1.length != 128) return (false, "");
        (bool c, bytes memory r) = G1ADD.staticcall(abi.encodePacked(q0, q1));
        if (!c || r.length != 128) return (false, "");
        return (true, r);
    }

    // ---------- 384-bit helpers (big-endian bytes) ----------

    function _modexp(bytes memory base, bytes memory e) internal view returns (bytes memory) {
        (bool ok, bytes memory r) = MODEXP.staticcall(abi.encodePacked(base.length, e.length, P.length, base, e, P));
        require(ok && r.length == 48, "modexp failed");
        return r;
    }

    function _mod(bytes memory v) internal view returns (bytes memory) {
        return _modexp(v, hex"01");
    }

    /// @dev v (48 bytes) + 4, returned as 49 bytes so nothing overflows.
    function _add4(bytes memory v) internal pure returns (bytes memory r) {
        r = new bytes(49);
        uint256 carry = 4;
        for (uint256 i = 48; i > 0; --i) {
            uint256 s = uint8(v[i - 1]) + carry;
            r[i] = bytes1(uint8(s & 0xff));
            carry = s >> 8;
        }
        r[0] = bytes1(uint8(carry));
    }

    /// @dev a - b for 48-byte a >= b.
    function _sub(bytes memory a, bytes memory b) internal pure returns (bytes memory r) {
        r = new bytes(48);
        uint256 borrow;
        for (uint256 i = 48; i > 0; --i) {
            uint256 ai = uint8(a[i - 1]);
            uint256 bi = uint8(b[i - 1]) + borrow;
            if (ai >= bi) {
                r[i - 1] = bytes1(uint8(ai - bi));
                borrow = 0;
            } else {
                r[i - 1] = bytes1(uint8(ai + 256 - bi));
                borrow = 1;
            }
        }
    }

    /// @dev a < b for 48-byte big-endian numbers.
    function _lt(bytes memory a, bytes memory b) internal pure returns (bool) {
        for (uint256 i; i < 48; ++i) {
            if (a[i] != b[i]) return uint8(a[i]) < uint8(b[i]);
        }
        return false;
    }
}
