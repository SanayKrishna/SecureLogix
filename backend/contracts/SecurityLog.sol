// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title SecurityLog
 * @dev A simple contract to store immutable hashes of log entries.
 */
contract SecurityLog {
    // This is an array that will store the hashes as strings.
    // 'public' makes it automatically readable from outside the contract.
    string[] public logHashes;

    // An 'event' is like a broadcast or a log entry from the smart contract itself.
    // It's a cheap way to store data on the blockchain that external apps can listen for.
    event LogHashAdded(uint256 indexed logId, string logHash, uint256 timestamp);

    /**
     * @dev Adds a new log hash to the blockchain.
     * @param _logHash The hash of the log entry to be stored.
     */
    function addLogHash(string memory _logHash) public {
        // Adds the new hash to the end of the 'logHashes' array.
        logHashes.push(_logHash);

        // Emits an event to signal that a hash was successfully added.
        // We include the new ID (which is the array's new length - 1),
        // the hash itself, and the current block's timestamp.
        emit LogHashAdded(logHashes.length - 1, _logHash, block.timestamp);
    }
}