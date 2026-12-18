import { BrowserProvider, Contract, JsonRpcProvider } from "ethers";
import DiplomaRegistry from "./contracts/DiplomaRegistry.json";

// Adresse du smart contract
export const CONTRACT_ADDRESS =
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// Connexion à MetaMask
export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error("MetaMask n'est pas installé.");
  }

  await window.ethereum.request({
    method: "eth_requestAccounts"
  });

  await window.ethereum.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: "0x7a69" }]
  });

  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();

  return { provider, signer, address };
}

// Smart contract avec signature MetaMask
export async function getContract() {
  const { provider, signer } = await connectWallet();

  if (await provider.getCode(CONTRACT_ADDRESS) === "0x") {
    throw new Error("Smart contract non déployé.");
  }

  return new Contract(
    CONTRACT_ADDRESS,
    DiplomaRegistry.abi,
    signer
  );
}

// Smart contract en lecture seule
export function getReadOnlyContract() {
  const provider = new JsonRpcProvider(
    "http://127.0.0.1:8545"
  );

  return new Contract(
    CONTRACT_ADDRESS,
    DiplomaRegistry.abi,
    provider
  );
}
