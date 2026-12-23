"""Constantes e funções compartilhadas pelos scripts de dados."""
import json
import sys
import time
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PASTA_SITE = RAIZ / "site"
PASTA_DADOS = PASTA_SITE / "dados"
PASTA_BRUTOS = RAIZ / "dados_brutos"

UA = {"User-Agent": "pix-brasil-dados-abertos"}

REGIOES = {"N": "Norte", "NE": "Nordeste", "CO": "Centro-Oeste", "SE": "Sudeste", "S": "Sul"}

# sigla, código IBGE, nome, artigo ("o", "a" ou ""), região, código e nome da capital.
# O artigo serve para escrever "no Ceará", "na Bahia", "em São Paulo".
_UFS = [
    ("AC", 12, "Acre", "o", "N", "1200401", "Rio Branco"),
    ("AL", 27, "Alagoas", "", "NE", "2704302", "Maceió"),
    ("AP", 16, "Amapá", "o", "N", "1600303", "Macapá"),
    ("AM", 13, "Amazonas", "o", "N", "1302603", "Manaus"),
    ("BA", 29, "Bahia", "a", "NE", "2927408", "Salvador"),
    ("CE", 23, "Ceará", "o", "NE", "2304400", "Fortaleza"),
    ("DF", 53, "Distrito Federal", "o", "CO", "5300108", "Brasília"),
    ("ES", 32, "Espírito Santo", "o", "SE", "3205309", "Vitória"),
    ("GO", 52, "Goiás", "", "CO", "5208707", "Goiânia"),
    ("MA", 21, "Maranhão", "o", "NE", "2111300", "São Luís"),
    ("MT", 51, "Mato Grosso", "o", "CO", "5103403", "Cuiabá"),
    ("MS", 50, "Mato Grosso do Sul", "o", "CO", "5002704", "Campo Grande"),
    ("MG", 31, "Minas Gerais", "", "SE", "3106200", "Belo Horizonte"),
    ("PA", 15, "Pará", "o", "N", "1501402", "Belém"),
    ("PB", 25, "Paraíba", "a", "NE", "2507507", "João Pessoa"),
    ("PR", 41, "Paraná", "o", "S", "4106902", "Curitiba"),
    ("PE", 26, "Pernambuco", "", "NE", "2611606", "Recife"),
    ("PI", 22, "Piauí", "o", "NE", "2211001", "Teresina"),
    ("RJ", 33, "Rio de Janeiro", "o", "SE", "3304557", "Rio de Janeiro"),
    ("RN", 24, "Rio Grande do Norte", "o", "NE", "2408102", "Natal"),
    ("RS", 43, "Rio Grande do Sul", "o", "S", "4314902", "Porto Alegre"),
    ("RO", 11, "Rondônia", "", "N", "1100205", "Porto Velho"),
    ("RR", 14, "Roraima", "", "N", "1400100", "Boa Vista"),
    ("SC", 42, "Santa Catarina", "", "S", "4205407", "Florianópolis"),
    ("SP", 35, "São Paulo", "", "SE", "3550308", "São Paulo"),
    ("SE", 28, "Sergipe", "", "NE", "2800308", "Aracaju"),
    ("TO", 17, "Tocantins", "o", "N", "1721000", "Palmas"),
]


def _uf(sigla, cod, nome, artigo, regiao, cap, cap_nome):
    # Quando a capital tem o nome do estado, o texto diz "a cidade de São Paulo" para não confundir.
    mesmo = cap_nome == nome
    de = {"o": "do", "a": "da", "": "de"}[artigo]
    return {
        "sigla": sigla,
        "cod": cod,
        "nome": nome,
        "artigo": artigo,
        "regiao": regiao,
        "capital": cap,
        "capital_nome": cap_nome,
        # forma usada no começo de frase e no meio do texto
        "cap_frase": f"a cidade {de} {cap_nome}" if mesmo else cap_nome,
        # rótulo curto em legendas
        "cap_legenda": "Capital" if mesmo else cap_nome,
        "nome_bc": nome.upper(),  # como o Banco Central escreve o estado
    }


UFS = {u[0]: _uf(*u) for u in _UFS}
POR_COD = {u["cod"]: u for u in UFS.values()}


def get_json(url: str, tentativas: int = 4, timeout: int = 180):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            print(f"  falhou ({e}); tentativa {i + 1}/{tentativas}", file=sys.stderr)
            time.sleep(3 * (i + 1))
    raise RuntimeError(f"Não consegui baixar {url[:110]}…")


def ler_js(caminho: Path):
    """Lê de volta um arquivo gravado por escrever_js."""
    t = caminho.read_text(encoding="utf-8")
    return json.loads(t[t.index("=") + 1: t.rindex(";")])


def escrever_js(caminho: Path, variavel: str, dados, origem: str) -> int:
    """Grava `window.<variavel>=<json>;` (abre direto no navegador, sem servidor)."""
    texto = json.dumps(dados, ensure_ascii=False, separators=(",", ":"))
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(f"// Gerado por {origem}. Não edite à mão.\nwindow.{variavel}={texto};\n", encoding="utf-8")
    return len(texto)
