import { useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { getContract } from "../blockchain";

function Etudiant() {
  const [address, setAddress] = useState("");
  const [diplomas, setDiplomas] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadDiplomas() {
    setLoading(true);
    setMessage("");
    setDiplomas([]);
    setAddress("");

    try {
      const contract = await getContract();
      const account = await contract.runner.getAddress();

      setAddress(account);

      const count = await contract.diplomaCount();
      const results = [];

      for (let i = 1n; i <= count; i++) {
        const diploma = await contract.diplomas(i);

        if (
          diploma.student.toLowerCase() ===
          account.toLowerCase()
        ) {
          results.push({
            id: i.toString(),
            hash: diploma.diplomaHash,
            issuer: diploma.issuer,
            date: new Date(
              Number(diploma.issuedAt) * 1000
            ).toLocaleDateString("fr-FR"),
            revoked: diploma.revoked
          });
        }
      }

      setDiplomas(results);

      if (results.length === 0) {
        setMessage("Aucun diplôme trouvé.");
      }

    } catch (error) {
      setMessage(error.shortMessage || error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="university-container">

      

      <div className="university-card">

        <h1>🎓 Espace Étudiant</h1>

        <p>
          Consultez vos diplômes enregistrés
          sur la blockchain.
        </p>

        <button
          className="button"
          onClick={loadDiplomas}
          disabled={loading}
        >
          {loading
            ? "Chargement..."
            : "Consulter mes diplômes"}
        </button>

        {address && (
          <div className="student-address">
            <strong>Adresse Ethereum :</strong>
            <p>{address}</p>
          </div>
        )}

        {message && (
          <div className="admin-message">
            {message}
          </div>
        )}

      </div>

      {diplomas.map(diploma => (
        <div
          className="university-card student-diploma"
          key={diploma.id}
        >

          <h2>Diplôme #{diploma.id}</h2>

          <div className={
            diploma.revoked
              ? "status-invalid"
              : "status-valid"
          }>
            {diploma.revoked
              ? "✗ Diplôme révoqué"
              : "✓ Diplôme valide"}
          </div>

          <p>
            <strong>Date d'émission :</strong>
            {" "}{diploma.date}
          </p>

          <p>
            <strong>Émetteur :</strong>
            {" "}{diploma.issuer}
          </p>

          <p>
            <strong>Empreinte SHA-256 :</strong>
            {" "}{diploma.hash}
          </p>

          <div className="qr-container">

            <h3>QR Code de vérification</h3>

            <QRCodeSVG
              value={
                `${window.location.origin}/verificateur?id=${diploma.id}`
              }
              size={180}
              level="M"
            />

            <p>
              Scannez ce QR code pour accéder
              à la vérification du diplôme.
            </p>

          </div>

        </div>
      ))}

    </div>
  );
}

export default Etudiant;