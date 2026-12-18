
from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, Base, get_db
from schemas import DiplomaCreate
from pydantic import ValidationError, BaseModel, Field
from pathlib import Path
from web3 import Web3

import json
import models
import hashlib
import uuid
import re


# ==========================================
# Initialisation de la base de données
# ==========================================

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DiplomaChain API",
    description="API de gestion des diplômes universitaires",
    version="1.0.0"
)


# ==========================================
# Configuration CORS
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


# ==========================================
# Configuration du stockage
# ==========================================

STORAGE_DIR = Path(__file__).resolve().parent / "storage"

STORAGE_DIR.mkdir(exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024

MAX_SQLITE_ID = 9223372036854775807


# ==========================================
# Connexion à la blockchain Hardhat
# ==========================================

w3 = Web3(
    Web3.HTTPProvider(
        "http://127.0.0.1:8545",
        request_kwargs={"timeout": 10}
    )
)

CONTRACT_ADDRESS = Web3.to_checksum_address(
    "0x5FbDB2315678afecb367f032d93F642f64180aa3"
)

EXPECTED_CHAIN_ID = 31337


# ==========================================
# Chargement de l'ABI du smart contract
# ==========================================

ABI_PATH = (
    Path(__file__).resolve().parent.parent
    / "frontend"
    / "src"
    / "contracts"
    / "DiplomaRegistry.json"
)

with open(ABI_PATH, encoding="utf-8") as f:
    contract_abi = json.load(f)["abi"]

contract = w3.eth.contract(
    address=CONTRACT_ADDRESS,
    abi=contract_abi
)


# ==========================================
# Modèle de synchronisation
# ==========================================

class DiplomaSync(BaseModel):

    blockchain_id: int = Field(
        gt=0,
        le=MAX_SQLITE_ID
    )


# ==========================================
# Page principale
# ==========================================

@app.get("/")
def home():

    return {
        "message": "Bienvenue sur DiplomaChain API",
        "status": "Backend operationnel"
    }


# ==========================================
# Vérification du serveur
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "OK",
        "service": "DiplomaChain Backend"
    }


# ==========================================
# Enregistrement d'un diplôme hors blockchain
# ==========================================

@app.post("/diplomas", status_code=201)
async def create_diploma(
    student_address: str = Form(...),
    student_name: str = Form(...),
    university: str = Form(...),
    degree: str = Form(...),
    graduation_year: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):

    # Validation des informations avec Pydantic

    try:

        data = DiplomaCreate(
            student_address=student_address,
            student_name=student_name,
            university=university,
            degree=degree,
            graduation_year=graduation_year
        )

    except ValidationError:

        raise HTTPException(
            status_code=422,
            detail="Informations du diplome invalides"
        )


    # Vérification de l'adresse Ethereum

    if (
        not Web3.is_address(data.student_address)
        or data.student_address.lower()
        == "0x0000000000000000000000000000000000000000"
    ):

        raise HTTPException(
            status_code=422,
            detail="Adresse Ethereum invalide"
        )


    # Lecture sécurisée du fichier PDF

    try:

        content = await file.read(MAX_FILE_SIZE + 1)

    finally:

        await file.close()


    # Vérification de la taille du fichier

    if len(content) > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Fichier trop volumineux : maximum 10 Mo"
        )


    # Vérification du type et de la signature PDF

    if (
        file.content_type != "application/pdf"
        or not content.startswith(b"%PDF-")
    ):

        raise HTTPException(
            status_code=400,
            detail="Seuls les fichiers PDF sont acceptes"
        )


    # Calcul de l'empreinte SHA-256

    diploma_hash = (
        "0x" + hashlib.sha256(content).hexdigest()
    )


    # Génération d'un nom de fichier unique

    filename = f"{uuid.uuid4()}.pdf"

    file_path = STORAGE_DIR / filename


    # Création du diplôme

    diploma = models.Diploma(
        **data.model_dump(),
        diploma_hash=diploma_hash,
        file_path=filename
    )


    # Enregistrement du PDF et des informations

    try:

        file_path.write_bytes(content)

        db.add(diploma)

        db.flush()

        diploma_id = diploma.id

        db.commit()

    except Exception:

        db.rollback()

        try:
            file_path.unlink(missing_ok=True)
        except OSError:
            pass

        raise HTTPException(
            status_code=500,
            detail="Erreur lors de l'enregistrement"
        )


    # Réponse envoyée au frontend

    return {
        "message": "Diplome enregistre hors blockchain",
        "id": diploma_id,
        "diploma_hash": diploma_hash,
        "blockchain_id": None
    }


# ==========================================
# Synchronisation SQLite et Blockchain
# ==========================================

@app.post("/diplomas/sync")
def sync_diploma(
    data: DiplomaSync,
    db: Session = Depends(get_db)
):

    # Vérification de la connexion blockchain

    try:

        if not w3.is_connected():

            raise HTTPException(
                status_code=503,
                detail="Blockchain indisponible"
            )


        # Vérification du réseau Hardhat

        if w3.eth.chain_id != EXPECTED_CHAIN_ID:

            raise HTTPException(
                status_code=503,
                detail="Reseau blockchain incorrect"
            )


        # Vérification de l'existence du smart contract

        if not w3.eth.get_code(CONTRACT_ADDRESS):

            raise HTTPException(
                status_code=503,
                detail="Smart contract introuvable"
            )


        # Vérification de l'identifiant blockchain

        count = contract.functions.diplomaCount().call()

        if data.blockchain_id > count:

            raise HTTPException(
                status_code=404,
                detail="Diplome blockchain introuvable"
            )


        # Récupération du diplôme sur la blockchain

        blockchain_diploma = contract.functions.diplomas(
            data.blockchain_id
        ).call()


    except HTTPException:

        raise


    except Exception:

        raise HTTPException(
            status_code=503,
            detail="Erreur de communication avec la blockchain"
        )


    # Extraction des informations blockchain

    student = blockchain_diploma[0]

    diploma_hash = Web3.to_hex(
        blockchain_diploma[1]
    )

    metadata_uri = blockchain_diploma[2]


    # ==========================================
    # Validation stricte de metadataURI
    # ==========================================

    match = re.fullmatch(
        r"diploma:([1-9][0-9]{0,18})",
        metadata_uri
    )

    if not match:

        raise HTTPException(
            status_code=400,
            detail="Reference du diplome invalide"
        )


    # Extraction de l'identifiant SQLite

    local_id = int(match.group(1))

    if local_id > MAX_SQLITE_ID:

        raise HTTPException(
            status_code=400,
            detail="Identifiant local invalide"
        )


    # Recherche du diplôme dans SQLite

    diploma = db.get(
        models.Diploma,
        local_id
    )

    if diploma is None:

        raise HTTPException(
            status_code=404,
            detail="Diplome SQLite introuvable"
        )


    # ==========================================
    # Vérification de l'intégrité
    # ==========================================

    if (
        diploma.diploma_hash.lower()
        != diploma_hash.lower()

        or diploma.student_address.lower()
        != student.lower()
    ):

        raise HTTPException(
            status_code=409,
            detail="Informations incompatibles"
        )


    # ==========================================
    # Vérification des associations existantes
    # ==========================================

    existing = db.query(models.Diploma).filter(
        models.Diploma.blockchain_id
        == data.blockchain_id
    ).first()


    if existing and existing.id != diploma.id:

        raise HTTPException(
            status_code=409,
            detail="Identifiant blockchain deja utilise"
        )


    if diploma.blockchain_id not in (
        None,
        data.blockchain_id
    ):

        raise HTTPException(
            status_code=409,
            detail="Diplome deja associe"
        )


    # ==========================================
    # Mise à jour de la base SQLite
    # ==========================================

    diploma.blockchain_id = data.blockchain_id

    diploma_id = diploma.id

    try:

        db.commit()

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Erreur de synchronisation"
        )


    # Réponse de synchronisation

    return {
        "message": "Synchronisation reussie",
        "id": diploma_id,
        "blockchain_id": data.blockchain_id
    }
