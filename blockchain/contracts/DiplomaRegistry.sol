// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

contract DiplomaRegistry is Ownable {

    struct Diploma {
        address student;
        bytes32 diplomaHash;
        string metadataURI;
        address issuer;
        uint256 issuedAt;
        bool revoked;
    }

    uint256 public diplomaCount;

    mapping(uint256 => Diploma) public diplomas;

    mapping(address => bool) public authorizedIssuers;

    event Issued(
        uint256 indexed diplomaId,
        address indexed student,
        address indexed issuer
    );

    event Revoked(
        uint256 indexed diplomaId,
        string reason
    );

    constructor() Ownable(msg.sender) {
        authorizedIssuers[msg.sender] = true;
    }

    // Autoriser une université
    function addIssuer(address issuer) public onlyOwner {
        require(issuer != address(0), "Adresse invalide");
        authorizedIssuers[issuer] = true;
    }

    // Retirer l'autorisation d'une université
    function removeIssuer(address issuer) public onlyOwner {
        authorizedIssuers[issuer] = false;
    }

    // Émettre un diplôme
    function issueDiploma(
        address student,
        bytes32 diplomaHash,
        string memory metadataURI
    ) public {

        require(
            authorizedIssuers[msg.sender],
            "Institution non autorisee"
        );

        require(student != address(0), "Etudiant invalide");
        require(diplomaHash != bytes32(0), "Hash invalide");

        diplomaCount++;

        diplomas[diplomaCount] = Diploma({
            student: student,
            diplomaHash: diplomaHash,
            metadataURI: metadataURI,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revoked: false
        });

        emit Issued(diplomaCount, student, msg.sender);
    }

    // Révoquer un diplôme
    function revokeDiploma(
        uint256 diplomaId,
        string memory reason
    ) public {

        require(
            diplomaId > 0 && diplomaId <= diplomaCount,
            "Diplome inexistant"
        );

        Diploma storage diploma = diplomas[diplomaId];

        require(
            msg.sender == diploma.issuer || msg.sender == owner(),
            "Non autorise"
        );

        require(!diploma.revoked, "Deja revoque");

        diploma.revoked = true;

        emit Revoked(diplomaId, reason);
    }

    // Vérifier un diplôme
    function verify(
        uint256 diplomaId,
        bytes32 diplomaHash
    ) public view returns (
        bool valid,
        address issuer,
        uint256 issuedAt,
        bool revoked
    ) {

        require(
            diplomaId > 0 && diplomaId <= diplomaCount,
            "Diplome inexistant"
        );

        Diploma memory diploma = diplomas[diplomaId];

        valid = (
            diploma.diplomaHash == diplomaHash
            && !diploma.revoked
        );

        return (
            valid,
            diploma.issuer,
            diploma.issuedAt,
            diploma.revoked
        );
    }
}