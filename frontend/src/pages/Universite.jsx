
import { useState } from "react";
import { isAddress, ZeroAddress } from "ethers";
import { getContract } from "../blockchain";

const REVOCATION_REASONS = [
  "Erreur administrative",
  "Document incorrect",
  "Diplome remplace",
  "Annulation administrative",
  "Autre motif"
];

function Universite() {

  const [studentAddress, setStudentAddress] = useState("");
  const [studentName, setStudentName] = useState("");
  const [university, setUniversity] = useState("ENSA Fès");
  const [degree, setDegree] = useState("");
  const [graduationYear, setGraduationYear] = useState("2027");

  const [file, setFile] = useState(null);
  const [hash, setHash] = useState("");
  const [message, setMessage] = useState("");
  const [txHash, setTxHash] = useState("");
  const [diplomaId, setDiplomaId] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [revokeId, setRevokeId] = useState("");
  const [reason, setReason] = useState("");
  const [revokeMessage, setRevokeMessage] = useState("");
  const [revoking, setRevoking] = useState(false);
  const [revokeSuccess, setRevokeSuccess] = useState(false);

  // ==========================================
  // Calcul SHA-256 dans le navigateur
  // ==========================================

  async function calculateHash(selectedFile) {

    const buffer = await selectedFile.arrayBuffer();

    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      buffer
    );

    const hashArray = Array.from(
      new Uint8Array(hashBuffer)
    );

    return "0x" + hashArray
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
  }

  // ==========================================
  // Sélection et validation du fichier PDF
  // ==========================================

  async function handleFileChange(e) {

    const selectedFile = e.target.files[0];

    setMessage("");
    setFile(null);
    setHash("");
    setSuccess(false);
    setDiplomaId("");
    setTxHash("");

    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setMessage("Veuillez sélectionner un fichier PDF.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setMessage("Le fichier dépasse 10 Mo.");
      return;
    }

    try {

      const calculatedHash = await calculateHash(
        selectedFile
      );

      setFile(selectedFile);
      setHash(calculatedHash);

    } catch {

      setMessage("Erreur lors du calcul du hash.");

    }
  }

  // ==========================================
  // Émission du diplôme
  // ==========================================

  async function handleSubmit(e) {

    e.preventDefault();

    setMessage("");
    setTxHash("");
    setDiplomaId("");
    setSuccess(false);

    const address = studentAddress.trim();

    // Vérification de l'adresse Ethereum

    if (
      !isAddress(address) ||
      address.toLowerCase() === ZeroAddress.toLowerCase()
    ) {
      setMessage(
        "Adresse Ethereum de l'étudiant invalide."
      );
      return;
    }

    // Vérification des informations

    if (
      !studentName.trim() ||
      !university.trim() ||
      !degree.trim()
    ) {
      setMessage(
        "Veuillez remplir toutes les informations."
      );
      return;
    }

    const year = Number(graduationYear);

    if (
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 2100
    ) {
      setMessage("Année d'obtention invalide.");
      return;
    }

    // Vérification du PDF

    if (!file || !hash) {
      setMessage(
        "Veuillez sélectionner un diplôme PDF."
      );
      return;
    }

    let backendId = null;

    try {

      setLoading(true);

      // Connexion au smart contract

      const contract = await getContract();

      const issuerAddress =
        await contract.runner.getAddress();

      // Vérification de l'autorisation

      const authorized =
        await contract.authorizedIssuers(
          issuerAddress
        );

      if (!authorized) {
        throw new Error(
          "Ce compte n'est pas une institution autorisée."
        );
      }

      // ==========================================
      // Enregistrement hors blockchain
      // ==========================================

      setMessage(
        "Enregistrement du PDF dans le backend..."
      );

      const formData = new FormData();

      formData.append("student_address", address);

      formData.append(
        "student_name",
        studentName.trim()
      );

      formData.append(
        "university",
        university.trim()
      );

      formData.append(
        "degree",
        degree.trim()
      );

      formData.append(
        "graduation_year",
        graduationYear
      );

      formData.append("file", file);

      const response = await fetch(
        "http://127.0.0.1:8000/diplomas",
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Erreur du backend Python."
        );
      }

      backendId = data.id;

      // Comparaison des hashes React et Python

      if (data.diploma_hash !== hash) {
        throw new Error(
          "Les empreintes SHA-256 ne correspondent pas."
        );
      }

      // Référence vers le document hors blockchain
      // Aucune donnée nominative dans cette référence

      const metadataURI = `diploma:${data.id}`;

      // ==========================================
      // Transaction blockchain
      // ==========================================

      setMessage(
        "Veuillez confirmer la transaction dans MetaMask."
      );

      const tx = await contract.issueDiploma(
        address,
        hash,
        metadataURI
      );

      setTxHash(tx.hash);

      setMessage(
        "Transaction en cours de confirmation..."
      );

      const receipt = await tx.wait();

      // Récupération de l'identifiant blockchain

      let blockchainId = null;

      for (const log of receipt.logs) {

        try {

          const event =
            contract.interface.parseLog(log);

          if (event && event.name === "Issued") {

            blockchainId =
              event.args[0].toString();

            break;
          }

        } catch {
          // Ignorer les autres événements
        }
      }

      if (!blockchainId) {
        throw new Error(
          "Transaction confirmée, mais identifiant introuvable."
        );
      }

      setDiplomaId(blockchainId);

      // ==========================================
      // Synchronisation automatique avec SQLite
      // ==========================================

      setMessage(
        "Synchronisation avec la base de données..."
      );

      try {

        const syncResponse = await fetch(
          "http://127.0.0.1:8000/diplomas/sync",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            body: JSON.stringify({
              blockchain_id: blockchainId
            })
          }
        );

        const syncData =
          await syncResponse.json();

        if (!syncResponse.ok) {
          throw new Error(
            syncData.detail ||
            "Erreur de synchronisation"
          );
        }

        setSuccess(true);

        setMessage(
          "Diplôme émis et synchronisé avec succès !"
        );

      } catch (syncError) {

        setSuccess(false);

        setMessage(
          "Diplôme émis sur la blockchain, mais la " +
          "synchronisation a échoué. ID blockchain : " +
          blockchainId +
          ". Ne pas émettre à nouveau. " +
          syncError.message
        );
      }

    } catch (error) {

      const detail =
        error.shortMessage || error.message;

      setSuccess(false);

      setMessage(
        backendId !== null
          ? `${detail} — Le document hors blockchain porte l'ID ${backendId}. Vérifiez son état avant de réessayer.`
          : detail
      );

    } finally {

      setLoading(false);

    }
  }

  // ==========================================
  // Révocation du diplôme
  // ==========================================

  async function handleRevoke(e) {

    e.preventDefault();

    setRevokeMessage("");
    setRevokeSuccess(false);

    // Vérification de l'identifiant

    if (!/^[1-9]\d*$/.test(revokeId.trim())) {

      setRevokeMessage(
        "Identifiant du diplôme invalide."
      );

      return;
    }

    // Vérification du motif prédéfini

    if (!REVOCATION_REASONS.includes(reason)) {

      setRevokeMessage(
        "Veuillez sélectionner un motif valide."
      );

      return;
    }

    try {

      setRevoking(true);

      const contract = await getContract();

      const id = BigInt(revokeId);

      const count =
        await contract.diplomaCount();

      if (id > count) {
        throw new Error("Diplôme introuvable.");
      }

      const diploma =
        await contract.diplomas(id);

      const connectedAddress =
        await contract.runner.getAddress();

      // Vérification de l'université émettrice

      if (
        diploma.issuer.toLowerCase() !==
        connectedAddress.toLowerCase()
      ) {

        throw new Error(
          "Vous n'êtes pas l'université émettrice."
        );
      }

      // Vérification de l'autorisation actuelle

      const authorized =
        await contract.authorizedIssuers(
          connectedAddress
        );

      if (!authorized) {

        throw new Error(
          "Cette institution n'est plus autorisée."
        );
      }

      // Vérification du statut

      if (diploma.revoked) {

        throw new Error(
          "Ce diplôme est déjà révoqué."
        );
      }

      setRevokeMessage(
        "Veuillez confirmer dans MetaMask."
      );

      // Transaction de révocation

      const tx = await contract.revokeDiploma(
        id,
        reason
      );

      await tx.wait();

      setRevokeSuccess(true);

      setRevokeMessage(
        "Diplôme révoqué avec succès sur la blockchain !"
      );

      setRevokeId("");
      setReason("");

    } catch (error) {

      setRevokeSuccess(false);

      setRevokeMessage(
        error.shortMessage || error.message
      );

    } finally {

      setRevoking(false);

    }
  }

  // ==========================================
  // Interface utilisateur
  // ==========================================

  return (

    <div className="university-container">

      {/* Formulaire d'émission */}

      <div className="university-card">

        <h1>🏫 Espace Université</h1>

        <p>
          Émission sécurisée des diplômes universitaires.
        </p>

        <form onSubmit={handleSubmit}>

          <label>
            Adresse Ethereum de l'étudiant
          </label>

          <input
            type="text"
            placeholder="0x..."
            value={studentAddress}
            onChange={e =>
              setStudentAddress(e.target.value)
            }
            disabled={loading}
            required
          />

          <label>
            Nom complet de l'étudiant
          </label>

          <input
            type="text"
            value={studentName}
            onChange={e =>
              setStudentName(e.target.value)
            }
            disabled={loading}
            required
          />

          <label>Université</label>

          <input
            type="text"
            value={university}
            onChange={e =>
              setUniversity(e.target.value)
            }
            disabled={loading}
            required
          />

          <label>Intitulé du diplôme</label>

          <input
            type="text"
            value={degree}
            onChange={e =>
              setDegree(e.target.value)
            }
            disabled={loading}
            required
          />

          <label>Année d'obtention</label>

          <input
            type="number"
            min="1900"
            max="2100"
            value={graduationYear}
            onChange={e =>
              setGraduationYear(e.target.value)
            }
            disabled={loading}
            required
          />

          <label>Diplôme PDF</label>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            disabled={loading}
            required
          />

          <small>
            Format PDF uniquement — Maximum 10 Mo.
          </small>

          {/* Affichage du hash */}

          {hash && (

            <div className="hash-result">

              <strong>
                Empreinte SHA-256 :
              </strong>

              <p>{hash}</p>

            </div>

          )}

          {/* Bouton d'émission */}

          <button
            type="submit"
            className="btn-issue"
            disabled={loading || !hash}
          >

            {loading
              ? "Traitement en cours..."
              : "Émettre le diplôme"}

          </button>

        </form>

        {/* Message de résultat */}

        {message && (

          <div
            role="status"
            className={
              success
                ? "status-valid"
                : "admin-message"
            }
          >

            {message}

          </div>

        )}

        {/* Identifiant blockchain */}

        {diplomaId && (

          <div className="status-valid">

            <strong>
              ID du diplôme blockchain :
            </strong>

            {" "}{diplomaId}

          </div>

        )}

        {/* Hash de la transaction */}

        {txHash && (

          <div className="transaction-hash">

            <strong>
              Hash de la transaction :
            </strong>

            <p>{txHash}</p>

          </div>

        )}

      </div>

      {/* Formulaire de révocation */}

      <div className="university-card">

        <h1>Révocation d'un diplôme</h1>

        <p>
          Annuler la validité d'un diplôme déjà émis.
        </p>

        <form onSubmit={handleRevoke}>

          <label>ID blockchain du diplôme</label>

          <input
            type="number"
            min="1"
            value={revokeId}
            onChange={e =>
              setRevokeId(e.target.value)
            }
            disabled={revoking}
            required
          />

          <label>Motif de révocation</label>

          <select
            value={reason}
            onChange={e =>
              setReason(e.target.value)
            }
            disabled={revoking}
            required
          >

            <option value="">
              Sélectionner un motif
            </option>

            <option value="Erreur administrative">
              Erreur administrative
            </option>

            <option value="Document incorrect">
              Document incorrect
            </option>

            <option value="Diplome remplace">
              Diplôme remplacé
            </option>

            <option value="Annulation administrative">
              Annulation administrative
            </option>

            <option value="Autre motif">
              Autre motif
            </option>

          </select>

          <div className="privacy-notice">

            🔒 Pour protéger les données personnelles,
            seuls les motifs prédéfinis sont proposés.

          </div>

          <button
            type="submit"
            className="btn-revoke-diploma"
            disabled={revoking || !reason}
          >

            {revoking
              ? "Révocation en cours..."
              : "Révoquer le diplôme"}

          </button>

        </form>

        {/* Résultat de la révocation */}

        {revokeMessage && (

          <div
            role="status"
            className={
              revokeSuccess
                ? "status-valid"
                : "admin-message"
            }
          >

            {revokeMessage}

          </div>

        )}

      </div>

    </div>

  );
}

export default Universite;
