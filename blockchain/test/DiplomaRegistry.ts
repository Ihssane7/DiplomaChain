import { describe, it } from "node:test";
import assert from "node:assert/strict";
import hre from "hardhat";
import { sha256, stringToHex } from "viem";

const { viem } = await hre.network.create();

describe("DiplomaRegistry", () => {

  // TEST 1 : Autoriser une institution
  it("L'administrateur peut autoriser une université", async () => {

    const contract = await viem.deployContract("DiplomaRegistry");

    const [, university] = await viem.getWalletClients();

    await contract.write.addIssuer([university.account.address]);

    const authorized = await contract.read.authorizedIssuers([
      university.account.address
    ]);

    assert.equal(authorized, true);
  });


  // TEST 2 : Émettre un diplôme
  it("Une université autorisée peut émettre un diplôme", async () => {

    const contract = await viem.deployContract("DiplomaRegistry");

    const [, university, student] = await viem.getWalletClients();

    await contract.write.addIssuer([university.account.address]);

    const diplomaHash = sha256(stringToHex("Diplome ENSA Fes"));

    await contract.write.issueDiploma(
      [student.account.address, diplomaHash, "diploma.json"],
      { account: university.account }
    );

    const count = await contract.read.diplomaCount();

    assert.equal(count, 1n);
  });


  // TEST 3 : Refuser une institution non autorisée
  it("Une personne non autorisée ne peut pas émettre", async () => {

    const contract = await viem.deployContract("DiplomaRegistry");

    const [, unknown, student] = await viem.getWalletClients();

    const diplomaHash = sha256(stringToHex("Faux diplome"));

    await assert.rejects(
      contract.write.issueDiploma(
        [student.account.address, diplomaHash, "fake.json"],
        { account: unknown.account }
      )
    );
  });


  // TEST 4 : Vérifier un diplôme
  it("Un diplôme authentique est valide", async () => {

    const contract = await viem.deployContract("DiplomaRegistry");

    const [, student] = await viem.getWalletClients();

    const diplomaHash = sha256(stringToHex("Diplome authentique"));

    await contract.write.issueDiploma([
      student.account.address,
      diplomaHash,
      "diploma.json"
    ]);

    const result = await contract.read.verify([1n, diplomaHash]);

    assert.equal(result[0], true);
    assert.equal(result[3], false);
  });


  // TEST 5 : Révoquer un diplôme
  it("Un diplôme révoqué devient invalide", async () => {

    const contract = await viem.deployContract("DiplomaRegistry");

    const [, student] = await viem.getWalletClients();

    const diplomaHash = sha256(stringToHex("Diplome a revoquer"));

    await contract.write.issueDiploma([
      student.account.address,
      diplomaHash,
      "diploma.json"
    ]);

    await contract.write.revokeDiploma([1n, "Erreur administrative"]);

    const result = await contract.read.verify([1n, diplomaHash]);

    assert.equal(result[0], false);
    assert.equal(result[3], true);
  });

  // TEST 6 : Retirer l'autorisation d'une université
it("L'administrateur peut retirer une université", async () => {

  const contract = await viem.deployContract("DiplomaRegistry");

  const [, university] = await viem.getWalletClients();

  await contract.write.addIssuer([university.account.address]);

  await contract.write.removeIssuer([university.account.address]);

  const authorized = await contract.read.authorizedIssuers([
    university.account.address
  ]);

  assert.equal(authorized, false);
});


// TEST 7 : Détecter un diplôme falsifié
it("Un diplôme modifié est considéré comme invalide", async () => {

  const contract = await viem.deployContract("DiplomaRegistry");

  const [, student] = await viem.getWalletClients();

  const originalHash = sha256(stringToHex("Diplome original"));
  const modifiedHash = sha256(stringToHex("Diplome falsifie"));

  await contract.write.issueDiploma([
    student.account.address,
    originalHash,
    "diploma.json"
  ]);

  const result = await contract.read.verify([1n, modifiedHash]);

  assert.equal(result[0], false);
});

});
