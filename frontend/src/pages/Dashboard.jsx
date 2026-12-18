import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

import { getReadOnlyContract } from "../blockchain";

function Dashboard() {
  const [total, setTotal] = useState(0);
  const [valid, setValid] = useState(0);
  const [revoked, setRevoked] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadStatistics() {
    setLoading(true);
    setMessage("");

    try {
      const contract = await getReadOnlyContract();
      const count = Number(await contract.diplomaCount());

      let revokedCount = 0;

      for (let i = 1; i <= count; i++) {
        const diploma = await contract.diplomas(i);

        if (diploma.revoked) {
          revokedCount++;
        }
      }

      setTotal(count);
      setRevoked(revokedCount);
      setValid(count - revokedCount);

    } catch (error) {
      console.error(error);
      setMessage("Impossible de charger les statistiques.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatistics();
  }, []);

  const rate = total > 0
    ? ((revoked / total) * 100).toFixed(1)
    : 0;

  const data = [
    { name: "Valides", value: valid },
    { name: "Révoqués", value: revoked }
  ];

  return (
    <div className="dashboard-container">

      <h1>📊 Tableau de bord</h1>

      <p>
        Statistiques des diplômes enregistrés sur la blockchain.
      </p>

      <button
        className="dashboard-refresh"
        onClick={loadStatistics}
        disabled={loading}
      >
        {loading ? "Chargement..." : "Actualiser les statistiques"}
      </button>

      {message && <p role="alert">{message}</p>}

      {!loading && !message && (
        <>
          <div className="stats-grid">

            <div className="stat-card stat-blue">
              <span>🎓</span>
              <h2>{total}</h2>
              <p>Diplômes émis</p>
            </div>

            <div className="stat-card stat-green">
              <span>✅</span>
              <h2>{valid}</h2>
              <p>Diplômes valides</p>
            </div>

            <div className="stat-card stat-red">
              <span>❌</span>
              <h2>{revoked}</h2>
              <p>Diplômes révoqués</p>
            </div>

            <div className="stat-card stat-purple">
              <span>📈</span>
              <h2>{rate}%</h2>
              <p>Taux de révocation</p>
            </div>

          </div>

          <div className="dashboard-chart">
            <h2>Répartition des diplômes</h2>

            {total > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={120}
                    label
                  >
                    <Cell fill="#22c55e" />
                    <Cell fill="#ef4444" />
                  </Pie>

                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p>Aucun diplôme enregistré.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;