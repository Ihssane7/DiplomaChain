import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getReadOnlyContract } from "../blockchain";

function Verificateur() {
  const [searchParams] = useSearchParams();

  const [diplomaId, setDiplomaId] = useState(
    searchParams.get("id") || ""
  );

  const [file, setFile] = useState(null);
  const [hash, setHash] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleVerify(e) {
    e.preventDefault();

    setResult(null);
    setMessage("");
    setHash("");

    if (!/^[1-9]\d*$/.test(diplomaId.trim())) {
      setMessage("Identifiant invalide.");
      return;
    }

    if (!file || file.type !== "application/pdf") {
      setMessage("Veuillez sélectionner un fichier PDF.");
      return;
    }

    try {
      setLoading(true);

      // Calcul SHA-256 du PDF
      const buffer = await file.arrayBuffer();

      const digest = await crypto.subtle.digest(
        "SHA-256",
        buffer
      );

      const calculatedHash =
        "0x" +
        Array.from(new Uint8Array(digest))
          .map(b => b.toString(16).padStart(2, "0"))
          .join("");

      setHash(calculatedHash);

      // Lecture de la blockchain
      const contract = getReadOnlyContract();

      const id = BigInt(diplomaId);
      const count = await contract.diplomaCount();

      if (id > count) {
        setMessage("Diplôme introuvable.");
        return;
      }

      const [valid, issuer, issuedAt, revoked] =
        await contract.verify(id, calculatedHash);

      setResult({
        valid,
        issuer,
        revoked,
        date: new Date(
          Number(issuedAt) * 1000
        ).toLocaleDateString("fr-FR")
      });

    } catch (error) {
      setMessage(error.shortMessage || error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="university-container">


      <div className="university-card">

        <h1>🔍 Espace Vérificateur</h1>

        <p>
          Vérifiez l'authenticité d'un diplôme
          sans créer de compte.
        </p>

        <form onSubmit={handleVerify}>

          <label>ID blockchain du diplôme</label>

          <input
            type="number"
            min="1"
            value={diplomaId}
            onChange={e => {
              setDiplomaId(e.target.value);
              setResult(null);
              setHash("");
            }}
            disabled={loading}
            required
          />

          <label>Diplôme PDF</label>

          <input
            type="file"
            accept=".pdf"
            onChange={e => {
              setFile(e.target.files[0]);
              setResult(null);
              setHash("");
            }}
            disabled={loading}
            required
          />

          <button
            type="submit"
            className="btn-verify"
            disabled={loading}
          >
            {loading
              ? "Vérification en cours..."
              : "Vérifier le diplôme"}
          </button>

        </form>

        {hash && (
          <div className="hash-result">
            <strong>Empreinte SHA-256 :</strong>
            <p>{hash}</p>
          </div>
        )}

        {message && (
          <div className="admin-message">
            {message}
          </div>
        )}

        {result && (
          <div className="verification-result">

            <div className={
              result.revoked
                ? "status-revoked"
                : result.valid
                  ? "status-valid"
                  : "status-invalid"
            }>
              {result.revoked
                ? "⚠ Diplôme révoqué — non valide"
                : result.valid
                  ? "✓ Diplôme authentique"
                  : "✗ Diplôme non authentique"}
            </div>

            <p>
              <strong>Émetteur enregistré :</strong>
              {" "}{result.issuer}
            </p>

            <p>
              <strong>Date d'émission enregistrée :</strong>
              {" "}{result.date}
            </p>

          </div>
        )}

      </div>
    </div>
  );
}

export default Verificateur;