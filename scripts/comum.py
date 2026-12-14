"""Constantes e funções compartilhadas pelos scripts de dados."""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PASTA_DADOS = RAIZ / "site" / "dados"
PASTA_BRUTOS = RAIZ / "dados_brutos"

# Região Metropolitana de Fortaleza (19 municípios, código IBGE de 7 dígitos).
# Confira a composição vigente antes de publicar.
RMF = {
    "2304400": "Fortaleza",
    "2303709": "Caucaia",
    "2307650": "Maracanaú",
    "2307700": "Maranguape",
    "2309706": "Pacatuba",
    "2301000": "Aquiraz",
    "2306256": "Itaitinga",
    "2304954": "Guaiúba",
    "2304285": "Eusébio",
    "2305233": "Horizonte",
    "2309607": "Pacajus",
    "2303956": "Chorozinho",
    "2312403": "São Gonçalo do Amarante",
    "2310852": "Pindoretama",
    "2303501": "Cascavel",
    "2310209": "Paracuru",
    "2310258": "Paraipaba",
    "2313500": "Trairi",
    "2312601": "São Luís do Curu",
}
FORTALEZA = "2304400"


def grupo(cod: str) -> str:
    if cod == FORTALEZA:
        return "fortaleza"
    return "rmf" if cod in RMF else "interior"
