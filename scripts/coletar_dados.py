"""
Baixa o Pix por município (Banco Central) e a população (IBGE) dos 184
municípios do Ceará e grava os arquivos que o site lê.

Só usa a biblioteca padrão do Python:
    python3 scripts/coletar_dados.py

Atenção ao comportamento da API do BC: o parâmetro DataBase NÃO é "o mês".
Ele devolve a série inteira a partir daquele mês, então pedimos desde 202011
(primeiro mês do Pix) e lemos o mês de cada linha (campo AnoMes).

Saídas:
    site/dados/pix-ceara.json   (formato compacto, um vetor por mês)
    site/dados/pix-ceara.js     (mesmo conteúdo em window.PIX_CE, abre sem servidor)
    dados_brutos/pix_ceara_bruto.json (linhas originais da API; fica fora do git)
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime

from comum import PASTA_BRUTOS, PASTA_DADOS, grupo

UA = {"User-Agent": "pix-ceara-dados-abertos"}
BCB = (
    "https://olinda.bcb.gov.br/olinda/servico/Pix_DadosAbertos/versao/v1/odata/"
    "TransacoesPixPorMunicipio(DataBase=@DataBase)"
)
IBGE_POP = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/{ano}"
    "/variaveis/9324?localidades=N6[N3[23]]"
)
IBGE_CENSO = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/2022"
    "/variaveis/93?localidades=N6[N3[23]]"
)
LIMITE = 100000  # a API não aceita $skip; um pedido grande traz tudo


def get_json(url: str, tentativas: int = 4):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            print(f"  falhou ({e}); tentativa {i + 1}/{tentativas}", file=sys.stderr)
            time.sleep(3 * (i + 1))
    raise RuntimeError(f"Não consegui baixar {url[:90]}…")


def baixar_bcb(base: str = "202011") -> list[dict]:
    filtro = urllib.parse.quote("Estado eq 'CEARÁ'", safe="'")
    url = f"{BCB}?@DataBase='{base}'&$format=json&$top={LIMITE}&$filter={filtro}"
    linhas = get_json(url).get("value", [])
    print(f"  BC: {len(linhas)} linhas")
    if len(linhas) >= LIMITE:
        raise RuntimeError("Resposta no limite do $top: aumente LIMITE.")
    return linhas


def baixar_populacao() -> tuple[dict[str, int], str]:
    ano = datetime.now().year
    for url, rotulo in [(IBGE_POP.format(ano=a), f"estimativa {a}") for a in (ano, ano - 1, ano - 2)] + [
        (IBGE_CENSO, "Censo 2022")
    ]:
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                series = json.load(r)[0]["resultados"][0]["series"]
            pop = {}
            for s in series:
                v = list(s["serie"].values())[0]
                if v not in ("-", "...", "X", None):
                    pop[s["localidade"]["id"]] = int(v)
            if len(pop) >= 180:
                print(f"  IBGE: {len(pop)} municípios ({rotulo})")
                return pop, rotulo
        except Exception as e:  # noqa: BLE001
            print(f"  IBGE falhou em {rotulo}: {e}", file=sys.stderr)
    raise RuntimeError("Não consegui a população do IBGE.")


def main():
    print("Baixando Pix por município (BC)…")
    bruto = baixar_bcb()
    PASTA_BRUTOS.mkdir(exist_ok=True)
    (PASTA_BRUTOS / "pix_ceara_bruto.json").write_text(json.dumps(bruto), encoding="utf-8")

    print("Baixando população (IBGE)…")
    pop, pop_rotulo = baixar_populacao()

    meses = sorted({int(l["AnoMes"]) for l in bruto})
    idx = {m: i for i, m in enumerate(meses)}
    por_cod: dict[str, dict] = {}
    for l in bruto:
        cod = str(l["Municipio_Ibge"])
        m = por_cod.setdefault(cod, {
            "id": cod,
            "nome": l["Municipio"].title().replace(" De ", " de ").replace(" Do ", " do ")
                     .replace(" Da ", " da ").replace(" Dos ", " dos ").replace(" Das ", " das "),
            "grupo": grupo(cod),
            "pop": pop.get(cod),
            "rec": [None] * len(meses), "pag": [None] * len(meses),
            "pf": [None] * len(meses), "pj": [None] * len(meses),
        })
        i = idx[int(l["AnoMes"])]
        g = lambda k: l.get(k) or 0  # noqa: E731
        m["rec"][i] = round(g("VL_RecebedorPF") + g("VL_RecebedorPJ"))
        m["pag"][i] = round(g("VL_PagadorPF") + g("VL_PagadorPJ"))
        m["pf"][i] = int(g("QT_PES_PagadorPF"))      # pessoas que fizeram Pix
        m["pj"][i] = int(g("QT_PES_RecebedorPJ"))    # empresas que receberam Pix

    municipios = sorted(por_cod.values(), key=lambda x: x["id"])
    # Meses incompletos: o Pix nasceu em 16/11/2020 e o mês corrente ainda está em andamento.
    # O site não os usa nas comparações.
    hoje = datetime.now().strftime("%Y-%m")
    rotulos = [f"{str(m)[:4]}-{str(m)[4:]}" for m in meses]
    parciais = [m for m in rotulos if m in ("2020-11", hoje)]
    pacote = {
        "fonte": "Banco Central do Brasil, Estatísticas do Pix (Transações Pix por Município); população: IBGE (" + pop_rotulo + ")",
        "gerado_em": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "meses": rotulos,
        "meses_parciais": parciais,
        "municipios": municipios,
    }
    texto = json.dumps(pacote, ensure_ascii=False, separators=(",", ":"))
    PASTA_DADOS.mkdir(parents=True, exist_ok=True)
    (PASTA_DADOS / "pix-ceara.json").write_text(texto, encoding="utf-8")
    (PASTA_DADOS / "pix-ceara.js").write_text(
        f"// Gerado por scripts/coletar_dados.py. Não edite à mão.\nwindow.PIX_CE={texto};\n",
        encoding="utf-8",
    )
    print(f"OK: {len(municipios)} municípios, {len(meses)} meses ({pacote['meses'][0]} a {pacote['meses'][-1]})")


if __name__ == "__main__":
    main()
