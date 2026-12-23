"""
Baixa o Pix por município (Banco Central) de todos os estados, a população,
os nomes oficiais dos municípios e as regiões metropolitanas (IBGE), e grava
os arquivos que o site lê.

Só usa a biblioteca padrão do Python:
    python3 scripts/coletar_dados.py           # baixa tudo de novo
    python3 scripts/coletar_dados.py --cache   # reaproveita o que já está em dados_brutos/

Atenção ao comportamento da API do BC: o parâmetro DataBase NÃO é "o mês".
Ele devolve a série inteira a partir daquele mês, então pedimos desde 202011
(primeiro mês do Pix) e lemos o mês de cada linha (campo AnoMes). A API também
não aceita $skip, por isso o pedido é feito estado por estado.

Saídas (todas em window.<VAR>, para abrir sem servidor):
    site/dados/uf/<uf>.js        PIX_UF: municípios do estado, mês a mês
    site/dados/brasil.js         PIX_BR: totais por estado, mês a mês, e a linha "não informado"
    site/dados/br-cidades.js     PIX_BR_CIDADES: as 5.570 cidades em 3 meses (mapa e busca nacionais)
    dados_brutos/                respostas originais das APIs (fora do git)
"""
import json
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

from comum import PASTA_BRUTOS, PASTA_DADOS, REGIOES, UFS, escrever_js, get_json

BCB = (
    "https://olinda.bcb.gov.br/olinda/servico/Pix_DadosAbertos/versao/v1/odata/"
    "TransacoesPixPorMunicipio(DataBase=@DataBase)"
)
IBGE_POP = (
    "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/{ano}"
    "/variaveis/9324?localidades=N6[all]"
)
IBGE_CENSO = "https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/2022/variaveis/93?localidades=N6[all]"
IBGE_MUNICIPIOS = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado"
IBGE_RM = "https://servicodados.ibge.gov.br/api/v1/localidades/regioes-metropolitanas"
LIMITE = 100000  # a API não aceita $skip; um pedido grande traz o estado inteiro
ORIGEM = "scripts/coletar_dados.py"
USAR_CACHE = "--cache" in sys.argv


def com_cache(nome: str, baixar):
    arq = PASTA_BRUTOS / nome
    if USAR_CACHE and arq.exists():
        return json.loads(arq.read_text(encoding="utf-8"))
    dados = baixar()
    arq.parent.mkdir(parents=True, exist_ok=True)
    arq.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")
    return dados


def baixar_bcb(nome_bc: str) -> list[dict]:
    filtro = urllib.parse.quote(f"Estado eq '{nome_bc}'", safe="'")
    url = f"{BCB}?@DataBase='202011'&$format=json&$top={LIMITE}&$filter={filtro}"
    linhas = get_json(url, timeout=300).get("value", [])
    if len(linhas) >= LIMITE:
        raise RuntimeError(f"{nome_bc}: resposta no limite do $top; aumente LIMITE.")
    return linhas


def valores_ibge(series) -> dict[str, int]:
    pop = {}
    for s in series:
        v = list(s["serie"].values())[0]
        if v not in ("-", "...", "X", None):
            pop[s["localidade"]["id"]] = int(v)
    return pop


def baixar_populacao() -> tuple[dict[str, int], str]:
    """Estimativa mais recente; um município que falte (criado há pouco) vem do ano anterior."""
    ano = datetime.now().year
    pop, rotulo = {}, None
    for a in (ano, ano - 1, ano - 2):
        try:
            series = com_cache(f"ibge_pop_{a}.json", lambda a=a: get_json(IBGE_POP.format(ano=a), timeout=120))
            p = valores_ibge(series[0]["resultados"][0]["series"])
        except Exception as e:  # noqa: BLE001
            print(f"  IBGE: estimativa {a} indisponível ({e})", file=sys.stderr)
            continue
        if len(p) < 5000:
            continue
        if rotulo is None:
            pop, rotulo = p, f"estimativa {a}"
        else:
            for k, v in p.items():
                if k not in pop:
                    print(f"  população de {k} veio da estimativa {a}", file=sys.stderr)
                    pop[k] = v
    if rotulo is None:
        series = com_cache("ibge_censo_2022.json", lambda: get_json(IBGE_CENSO, timeout=120))
        pop, rotulo = valores_ibge(series[0]["resultados"][0]["series"]), "Censo 2022"
    print(f"  IBGE: população de {len(pop)} municípios ({rotulo})")
    return pop, rotulo


def mes_rotulo(m: int) -> str:
    return f"{str(m)[:4]}-{str(m)[4:]}"


def main():
    print("Baixando nomes e regiões metropolitanas (IBGE)…")
    nomes = {str(m["municipio-id"]): m["municipio-nome"] for m in com_cache("ibge_municipios.json", lambda: get_json(IBGE_MUNICIPIOS))}
    rms = com_cache("ibge_rm.json", lambda: get_json(IBGE_RM))
    print("Baixando população (IBGE)…")
    pop, pop_rotulo = baixar_populacao()

    print("Baixando Pix por município (BC), estado por estado…")
    alvos = [(u["sigla"], u["nome_bc"]) for u in UFS.values()] + [("ND", "NAO INFORMADO")]

    def um(alvo):
        sigla, nome_bc = alvo
        linhas = com_cache(f"bc/{sigla}.json", lambda: baixar_bcb(nome_bc))
        print(f"  {sigla}: {len(linhas)} linhas")
        return sigla, linhas

    with ThreadPoolExecutor(max_workers=4) as ex:
        bruto = dict(ex.map(um, alvos))

    meses = sorted({int(l["AnoMes"]) for ls in bruto.values() for l in ls})
    idx = {m: i for i, m in enumerate(meses)}
    rotulos = [mes_rotulo(m) for m in meses]
    # Meses incompletos: o Pix nasceu em 16/11/2020 e o mês corrente ainda está em andamento.
    hoje = datetime.now().strftime("%Y-%m")
    parciais = [m for m in rotulos if m in ("2020-11", hoje)]
    vazio = lambda: [None] * len(meses)  # noqa: E731
    gerado = datetime.now().strftime("%Y-%m-%d %H:%M")
    fonte = (
        "Banco Central do Brasil, Estatísticas do Pix (Transações Pix por Município); "
        f"população: IBGE ({pop_rotulo})"
    )
    comum = {"fonte": fonte, "gerado_em": gerado, "meses": rotulos, "meses_parciais": parciais}

    # índices de referência (mesma regra de site/js/dados.js)
    ref = len(rotulos) - 1
    while rotulos[ref] in parciais:
        ref -= 1
    ini = 0
    while rotulos[ini] in parciais:
        ini += 1
    ref12 = ref - 12

    ufs_br, cidades, faltas = [], [], []
    for sigla, u in UFS.items():
        # região metropolitana da capital, só com os municípios do próprio estado
        # (a RIDE de Teresina, por exemplo, inclui cidades do Maranhão)
        rm_nome, rm = None, set()
        for r in rms:
            ids = {str(m["id"]) for m in r["municipios"]}
            if u["capital"] in ids:
                rm_nome, rm = r["nome"], {i for i in ids if i[:2] == str(u["cod"])}
                break

        por_cod: dict[str, dict] = {}
        for l in bruto[sigla]:
            cod = str(l["Municipio_Ibge"])
            m = por_cod.get(cod)
            if m is None:
                nome = nomes.get(cod) or l["Municipio"].title()
                grupo = "capital" if cod == u["capital"] else ("rm" if cod in rm else "interior")
                m = por_cod[cod] = {"id": cod, "nome": nome, "grupo": grupo, "pop": pop.get(cod),
                                    "rec": vazio(), "pf": vazio(), "pj": vazio(), "_pag": vazio()}
                if m["pop"] is None:
                    faltas.append(f"{sigla} {cod} {nome}")
            i = idx[int(l["AnoMes"])]
            g = lambda k: l.get(k) or 0  # noqa: E731
            m["rec"][i] = round(g("VL_RecebedorPF") + g("VL_RecebedorPJ"))
            m["_pag"][i] = round(g("VL_PagadorPF") + g("VL_PagadorPJ"))
            m["pf"][i] = int(g("QT_PES_PagadorPF"))  # pessoas que fizeram Pix
            m["pj"][i] = int(g("QT_PES_RecebedorPJ"))  # empresas que receberam Pix
        ms = sorted(por_cod.values(), key=lambda x: x["id"])

        info = {k: u[k] for k in ("sigla", "cod", "nome", "artigo", "regiao", "capital", "capital_nome", "cap_frase", "cap_legenda")}
        info["regiao_nome"] = REGIOES[u["regiao"]]
        info["rm_nome"] = rm_nome if len(rm) > 1 else None
        pacote = {**comum, "uf": info,
                  "municipios": [{k: v for k, v in m.items() if not k.startswith("_")} for m in ms]}
        tam = escrever_js(PASTA_DADOS / "uf" / f"{sigla.lower()}.js", "PIX_UF", pacote, ORIGEM)

        def soma(campo, f=lambda m: True):
            return [sum((m[campo][i] or 0) for m in ms if f(m)) for i in range(len(meses))]

        com_pop = [m for m in ms if m["pop"]]
        cap = next(m for m in ms if m["id"] == u["capital"])
        ufs_br.append({
            **info, "n": len(ms), "pop": sum(m["pop"] for m in com_pop), "pop_cap": cap["pop"],
            "rec": soma("rec"), "pag": soma("_pag"), "pf": soma("pf"), "pj": soma("pj"),
            "rec_cap": cap["rec"],
            "c50": [sum(1 for m in com_pop if m["pf"][i] is not None and 100 * m["pf"][i] / m["pop"] > 50) for i in range(len(meses))],
        })
        for m in ms:
            cidades.append([m["id"], m["nome"], sigla, m["pop"], m["pf"][ini], m["pf"][ref12], m["pf"][ref],
                            m["rec"][ref], m["pj"][ref12], m["pj"][ref]])
        print(f"  {sigla}: {len(ms)} municípios, {tam / 1e3:.0f} KB")

    nd = {"rec": vazio(), "pag": vazio(), "pf": vazio(), "pj": vazio()}
    for l in bruto["ND"]:
        i = idx[int(l["AnoMes"])]
        g = lambda k: l.get(k) or 0  # noqa: E731
        nd["rec"][i] = round(g("VL_RecebedorPF") + g("VL_RecebedorPJ"))
        nd["pag"][i] = round(g("VL_PagadorPF") + g("VL_PagadorPJ"))
        nd["pf"][i] = int(g("QT_PES_PagadorPF"))
        nd["pj"][i] = int(g("QT_PES_RecebedorPJ"))

    escrever_js(PASTA_DADOS / "brasil.js", "PIX_BR", {**comum, "regioes": REGIOES, "ufs": ufs_br, "nao_informado": nd}, ORIGEM)
    escrever_js(PASTA_DADOS / "br-cidades.js", "PIX_BR_CIDADES", {
        "meses": {"ini": rotulos[ini], "ref12": rotulos[ref12], "ref": rotulos[ref]},
        "campos": ["id", "nome", "uf", "pop", "pf_ini", "pf_ref12", "pf_ref", "rec_ref", "pj_ref12", "pj_ref"],
        "linhas": cidades,
    }, ORIGEM)

    # ---------------------------------------------------------- conferência
    n = sum(u["n"] for u in ufs_br)
    total = sum(u["rec"][ref] for u in ufs_br)
    print(f"\nOK: {n} municípios em {len(ufs_br)} estados, {len(meses)} meses ({rotulos[0]} a {rotulos[-1]}); referência {rotulos[ref]}")
    print(f"   recebido em {rotulos[ref]}: R$ {total / 1e9:,.1f} bi nos municípios + R$ {(nd['rec'][ref] or 0) / 1e9:,.1f} bi sem município informado")
    if faltas:
        print(f"   ATENÇÃO, {len(faltas)} município(s) sem população: {', '.join(faltas)}", file=sys.stderr)


if __name__ == "__main__":
    main()
