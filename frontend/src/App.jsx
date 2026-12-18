import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useLocation
} from "react-router-dom";

import Universite from "./pages/Universite";
import Administrateur from "./pages/Administrateur";
import Etudiant from "./pages/Etudiant";
import Verificateur from "./pages/Verificateur";
import Historique from "./pages/Historique";
import Dashboard from "./pages/Dashboard";
import { connectWallet } from "./blockchain";
import "./App.css";

// Barre de navigation commune
function Navbar() {

  const [account, setAccount] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleConnect() {
    try {
      setError("");
      setLoading(true);

      const wallet = await connectWallet();
      setAccount(wallet.address);

    } catch (err) {
      setError(err.message || "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!window.ethereum) return;

    let active = true;

    async function updateWallet() {
      try {
        const chainId = await window.ethereum.request({
          method: "eth_chainId"
        });

        const accounts = await window.ethereum.request({
          method: "eth_accounts"
        });

        if (active) {
          setAccount(
            chainId === "0x7a69"
              ? accounts[0] || ""
              : ""
          );
        }

      } catch {
        if (active) setAccount("");
      }
    }

    updateWallet();

    window.ethereum.on("accountsChanged", updateWallet);
    window.ethereum.on("chainChanged", updateWallet);

    return () => {
      active = false;

      window.ethereum.removeListener(
        "accountsChanged",
        updateWallet
      );

      window.ethereum.removeListener(
        "chainChanged",
        updateWallet
      );
    };
  }, []);

  return (
    <header className="navbar global-navbar">

      <Link to="/" className="logo">
        🎓 DiplomaChain
      </Link>

      <nav>
        <NavLink to="/" end>Accueil</NavLink>

        <NavLink to="/universite">
          Université
        </NavLink>

        <NavLink to="/etudiant">
          Étudiant
        </NavLink>

        <NavLink to="/verificateur">
          Vérificateur
        </NavLink>

        <NavLink to="/administrateur">
          Administrateur
        </NavLink>

        <NavLink to="/historique">
          Historique
        </NavLink>

        <NavLink to="/dashboard">
          Dashboard
        </NavLink>
      </nav>

      <button
        className={`wallet-button ${account ? "connected" : ""}`}
        onClick={handleConnect}
        disabled={loading}
      >
        {loading
          ? "Connexion..."
          : account
          ? `🟢 ${account.slice(0, 6)}...${account.slice(-4)}`
          : "🦊 Connecter MetaMask"}
      </button>

      {error && (
        <div className="wallet-error" role="alert">
          {error}
        </div>
      )}

    </header>
  );
}

// Gestion du défilement entre les pages
function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))
        ?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
}

// Page d'accueil
function Accueil() {

  return (
    <main>

      <section className="hero" id="accueil">

        <h1>Vérifiez vos diplômes en toute confiance</h1>

        <p>
          Une plateforme basée sur la blockchain pour
          garantir l'authenticité, l'intégrité et la
          traçabilité des diplômes universitaires.
        </p>

        <a href="#services" className="button">
          Découvrir nos services
        </a>

      </section>

      <section className="services" id="services">

        <h2>Nos services</h2>

        <div className="cards">

          {/* Espace Université */}

          <div className="card">
            <div className="icon">🏫</div>
            <h3>Université</h3>

            <p>
              Émettez et gérez les diplômes
              de manière sécurisée.
            </p>

            <Link to="/universite" className="card-link">
              Accéder
            </Link>
          </div>

          {/* Espace Étudiant */}

          <div className="card">
            <div className="icon">🎓</div>
            <h3>Étudiant</h3>

            <p>
              Consultez vos diplômes et
              partagez leur QR code.
            </p>

            <Link to="/etudiant" className="card-link">
              Accéder
            </Link>
          </div>

          {/* Espace Vérificateur */}

          <div className="card">
            <div className="icon">🔍</div>
            <h3>Vérificateur</h3>

            <p>
              Vérifiez l'authenticité d'un diplôme
              en quelques secondes.
            </p>

            <Link to="/verificateur" className="card-link">
              Accéder
            </Link>
          </div>

          {/* Espace Administrateur */}

          <div className="card">
            <div className="icon">🔐</div>
            <h3>Administrateur</h3>

            <p>
              Gérez les institutions autorisées
              sur la plateforme.
            </p>

            <Link to="/administrateur" className="card-link">
              Accéder
            </Link>
          </div>

          {/* Historique */}

          <div className="card">
            <div className="icon">📜</div>
            <h3>Historique</h3>

            <p>
              Consultez les émissions et les
              révocations enregistrées.
            </p>

            <Link to="/historique" className="card-link">
              Accéder
            </Link>
          </div>

          {/* Dashboard */}

          <div className="card">
            <div className="icon">📊</div>
            <h3>Dashboard</h3>

            <p>
              Visualisez les statistiques
              des diplômes sur la blockchain.
            </p>

            <Link to="/dashboard" className="card-link">
              Accéder
            </Link>
          </div>

        </div>

      </section>

      <section className="about" id="apropos">

        <h2>À propos de DiplomaChain</h2>

        <p>
          DiplomaChain utilise la technologie blockchain
          et les smart contracts pour faciliter
          la vérification des diplômes tout en
          protégeant les données personnelles.
        </p>

      </section>

    </main>
  );
}

// Pied de page commun
function Footer() {
  return (
    <footer>
      <p>
        © 2026 DiplomaChain — Projet Blockchain ENSA Fès
      </p>
    </footer>
  );
}

// Configuration générale
function App() {

  return (
    <BrowserRouter>

      <ScrollToTop />

      <div className="app app-layout">

        <Navbar />

        <div className="page-content">

          <Routes>

            <Route path="/" element={<Accueil />} />

            <Route
              path="/universite"
              element={<Universite />}
            />

            <Route
              path="/administrateur"
              element={<Administrateur />}
            />

            <Route
              path="/etudiant"
              element={<Etudiant />}
            />

            <Route
              path="/verificateur"
              element={<Verificateur />}
            />

            <Route
              path="/historique"
              element={<Historique />}
            />

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

          </Routes>

        </div>

        <Footer />

      </div>

    </BrowserRouter>
  );
}

export default App;