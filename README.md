# DiplomaChain

Plateforme d'émission, de vérification et de révocation
des diplômes universitaires basée sur la blockchain.

Projet de fin de module Technologie Blockchain — ENSA Fès
Année universitaire 2026-2027.

## Objectifs

- Garantir l'intégrité des diplômes.
- Lutter contre la falsification des documents.
- Assurer la traçabilité des émissions et révocations.
- Protéger les données personnelles hors blockchain.

## Technologies utilisées

- Blockchain : Ethereum, Solidity, Hardhat, OpenZeppelin
- Frontend : React, JavaScript, Vite, ethers.js
- Backend : Python, FastAPI, SQLAlchemy
- Base de données : SQLite
- Wallet : MetaMask
- Hachage : SHA-256
- Visualisation : Recharts

## Fonctionnalités

- Gestion des universités autorisées
- Émission et révocation des diplômes
- Consultation des diplômes par les étudiants
- Génération de QR codes
- Vérification de l'authenticité des PDF
- Historique des transactions
- Tableau de bord statistique

## Installation et lancement

### 1. Blockchain

```powershell
cd blockchain
npm.cmd ci
npx.cmd hardhat node
```

Dans un deuxième terminal, depuis la racine du projet :

```powershell
cd blockchain
npx.cmd hardhat ignition deploy ignition/modules/DiplomaRegistry.ts --network localhost
```

### 2. Backend

Dans un nouveau terminal, depuis la racine du projet :

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

API : http://127.0.0.1:8000

Swagger : http://127.0.0.1:8000/docs

### 3. Frontend

Dans un nouveau terminal, depuis la racine du projet :

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Application : http://localhost:5173

### 4. Configuration MetaMask

- Nom du réseau : Hardhat Local
- RPC URL : http://127.0.0.1:8545
- Chain ID : 31337
- Symbole : ETH

Utiliser uniquement les comptes de test fournis par Hardhat.

Vérifier que l'adresse du contrat déployé correspond
à celle configurée dans le frontend et le backend.

## Tests

Depuis le dossier blockchain :

```powershell
npx.cmd hardhat test
npx.cmd hardhat test --coverage
```

Résultats obtenus :

- 12 tests réussis, dont 7 dédiés à DiplomaRegistry.
- 100 % de couverture des lignes et des instructions.
- Aucune vulnérabilité connue signalée lors des audits
  finaux des dépendances.

## Sécurité

Les documents PDF et les données personnelles sont
conservés hors blockchain.

Le smart contract assure le contrôle d'accès,
la vérification des empreintes et la révocation.

Le projet constitue un prototype pédagogique
déployé sur un réseau blockchain local.