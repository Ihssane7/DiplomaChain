import { useState } from "react";
import { Link } from "react-router-dom";
import { isAddress, ZeroAddress } from "ethers";
import { getContract, getReadOnlyContract } from "../blockchain";

export default function Administrateur() {

  const [issuer, setIssuer] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(null);
  const [txHash, setTxHash] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAction(action) {

    setMessage("");
    setStatus(null);
    setTxHash("");

    const address = issuer.trim();

    if (!isAddress(address) || address === ZeroAddress) {
      setMessage("Adresse Ethereum invalide.");
      return;
    }

    try {
      setLoading(true);

      if (action === "verify") {

        const contract = getReadOnlyContract();
        const authorized = await contract.authorizedIssuers(address);

        setStatus(authorized);
        setMessage("Vérification terminée.");

      } else {

        const contract = await getContract();

        const owner = await contract.owner();
        const connectedAddress = await contract.runner.getAddress();

        if (owner.toLowerCase() !== connectedAddress.toLowerCase()) {
          throw new Error(
            "Seul l'administrateur peut effectuer cette opération."
          );
        }

        let tx;

        if (action === "add") {
          tx = await contract.addIssuer(address);
        } else {
          tx = await contract.removeIssuer(address);
        }

        setTxHash(tx.hash);
        setMessage("Transaction en cours de confirmation...");

        await tx.wait();

        const authorized = await contract.authorizedIssuers(address);
        setStatus(authorized);

        setMessage(
          action === "add"
            ? "Université autorisée avec succès."
            : "Autorisation retirée avec succès."
        );
      }

    } catch (error) {
      setMessage(error.shortMessage || error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-container">

      <div className="admin-card">

        <h1>🔐 Espace Administrateur</h1>

        <p>Gestion des institutions universitaires autorisées.</p>

        <label>Adresse Ethereum de l'université</label>

        <input
          type="text"
          placeholder="0x..."
          value={issuer}
          disabled={loading}
          onChange={(e) => {
            setIssuer(e.target.value);
            setStatus(null);
            setMessage("");
            setTxHash("");
          }}
        />

        <div className="admin-actions">

          <button
            className="btn-authorize"
            disabled={loading}
            onClick={() => handleAction("add")}
          >
            Autoriser l'université
          </button>

          <button
            className="btn-revoke"
            disabled={loading}
            onClick={() => handleAction("remove")}
          >
            Retirer l'autorisation
          </button>

          <button
            className="btn-verify"
            disabled={loading}
            onClick={() => handleAction("verify")}
          >
            Vérifier le statut
          </button>

        </div>

        {loading && <p>Traitement en cours...</p>}

        {status !== null && (
          <div className={status ? "status-valid" : "status-invalid"}>
            {status
              ? "✓ Université autorisée"
              : "✗ Université non autorisée"}
          </div>
        )}

        {message && (
          <div className="admin-message">
            {message}
          </div>
        )}

        {txHash && (
          <div className="transaction-hash">
            <strong>Hash de la transaction :</strong>
            <p>{txHash}</p>
          </div>
        )}

      </div>
    </div>
  );
}