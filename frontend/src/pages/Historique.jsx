import { useState } from "react";
import { Link } from "react-router-dom";
import { getReadOnlyContract } from "../blockchain";

function Historique() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function loadHistory() {
    setLoading(true);
    setMessage("");

    try {
      const contract = getReadOnlyContract();

      const issuedEvents = await contract.queryFilter(
        contract.filters.Issued(), 0, "latest"
      );

      const revokedEvents = await contract.queryFilter(
        contract.filters.Revoked(), 0, "latest"
      );

      const issued = issuedEvents.map(event => ({
        type: "Émission",
        id: event.args[0].toString(),
        student: event.args[1],
        issuer: event.args[2],
        block: event.blockNumber,
        index: event.index,
        transaction: event.transactionHash
      }));

      const revoked = revokedEvents.map(event => ({
        type: "Révocation",
        id: event.args[0].toString(),
        reason: event.args[1],
        block: event.blockNumber,
        index: event.index,
        transaction: event.transactionHash
      }));

      const history = [...issued, ...revoked].sort(
        (a, b) => b.block - a.block || b.index - a.index
      );

      setEvents(history);

      if (history.length === 0) {
        setMessage("Aucun événement enregistré.");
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

        <h1>📜 Historique des événements</h1>

        <p>
          Consultez les émissions et les révocations
          enregistrées sur la blockchain.
        </p>

        <button
          className="btn-verify"
          onClick={loadHistory}
          disabled={loading}
        >
          {loading
            ? "Chargement..."
            : "Afficher l'historique"}
        </button>

        {message && (
          <div className="admin-message">
            {message}
          </div>
        )}

        {events.map(event => (
          <div
            className="history-event"
            key={`${event.transaction}-${event.index}`}
          >

            <div className={
              event.type === "Émission"
                ? "status-valid"
                : "status-invalid"
            }>
              {event.type === "Émission"
                ? "✓ Émission"
                : "✗ Révocation"}
              {" — Diplôme #"}{event.id}
            </div>

            {event.student && (
              <p>
                <strong>Étudiant :</strong>
                {" "}{event.student}
              </p>
            )}

            {event.issuer && (
              <p>
                <strong>Émetteur :</strong>
                {" "}{event.issuer}
              </p>
            )}

            {event.reason && (
              <p>
                <strong>Motif :</strong>
                {" "}{event.reason}
              </p>
            )}

            <p>
              <strong>Bloc :</strong>
              {" "}{event.block}
            </p>

            <p>
              <strong>Transaction :</strong>
              {" "}{event.transaction}
            </p>

          </div>
        ))}

      </div>
    </div>
  );
}

export default Historique;