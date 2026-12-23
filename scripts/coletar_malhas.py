"""
Baixa as malhas do IBGE (API de malhas v3) e grava os mapas que o site lê.

    python3 scripts/coletar_malhas.py           # baixa de novo
    python3 scripts/coletar_malhas.py --cache   # reaproveita dados_brutos/malhas/

Saídas (window.<VAR>, abrem sem servidor):
    site/dados/geo/<uf>.js           GEO_UF: municípios do estado (3 casas decimais)
    site/dados/geo/estados.js        GEO_ESTADOS: os 27 estados (id = sigla)
    site/dados/geo/br-municipios.js  GEO_BR_MUNICIPIOS: as cidades do Brasil, leve, para o mapa plano nacional

Cuidado: o IBGE segue a regra do GeoJSON (anel externo no sentido anti-horário), e o D3
espera o contrário. Sem reorientar, o D3 entende cada município como "o mundo menos o município".
"""
import json
import sys

from comum import PASTA_BRUTOS, PASTA_DADOS, UFS, escrever_js, get_json, ler_js

MALHA = "https://servicodados.ibge.gov.br/api/v3/malhas/{alvo}?intrarregiao={nivel}&formato=application/vnd.geo+json&qualidade={q}"
ORIGEM = "scripts/coletar_malhas.py"
USAR_CACHE = "--cache" in sys.argv
SIGLA_POR_COD = {str(u["cod"]): s for s, u in UFS.items()}
# Todo estado ocupa a mesma caixa na tela. Com 300 municípios ou mais (MG, SP, RS, BA, PR), cada um fica
# pequeno e a malha "mínima" do IBGE basta: o arquivo e o desenho ficam 4 a 5 vezes mais leves.
# Rode scripts/coletar_dados.py antes, para saber quantos municípios cada estado tem.
MUITOS_MUNICIPIOS = 300


def baixar(nome, url):
    arq = PASTA_BRUTOS / "malhas" / nome
    if USAR_CACHE and arq.exists():
        return json.loads(arq.read_text(encoding="utf-8"))
    g = get_json(url)
    arq.parent.mkdir(parents=True, exist_ok=True)
    arq.write_text(json.dumps(g), encoding="utf-8")
    return g


def area(anel):
    return sum(anel[i][0] * anel[i + 1][1] - anel[i + 1][0] * anel[i][1] for i in range(len(anel) - 1)) / 2


def limpar(anel, casas):
    """Arredonda, tira pontos repetidos e devolve None se o anel sumir."""
    out = []
    for x, y in anel:
        p = [round(x, casas), round(y, casas)]
        if not out or out[-1] != p:
            out.append(p)
    if out[0] != out[-1]:
        out.append(out[0])
    return out if len(out) >= 4 and area(out) != 0 else None


def preparar(g, casas, id_de):
    feats = []
    for f in g["features"]:
        geo = f["geometry"]
        polys = [geo["coordinates"]] if geo["type"] == "Polygon" else geo["coordinates"]
        novos = []
        for poli in polys:
            aneis = []
            for k, anel in enumerate(poli):
                a = limpar(anel, casas)
                if a is None:
                    if k == 0:
                        break  # o anel externo sumiu: o polígono inteiro é pequeno demais
                    continue
                # D3: externo no sentido horário (área negativa), buracos no anti-horário
                if (area(a) > 0) == (k == 0):
                    a.reverse()
                aneis.append(a)
            if aneis:
                novos.append(aneis)
        if not novos:
            continue
        geom = {"type": "Polygon", "coordinates": novos[0]} if len(novos) == 1 else {"type": "MultiPolygon", "coordinates": novos}
        feats.append({"type": "Feature", "properties": {"id": id_de(f["properties"]["codarea"])}, "geometry": geom})
    return {"type": "FeatureCollection", "features": feats}


def main():
    total = 0
    for sigla, u in UFS.items():
        n = len(ler_js(PASTA_DADOS / "uf" / f"{sigla.lower()}.js")["municipios"])
        q = "minima" if n >= MUITOS_MUNICIPIOS else "intermediaria"
        g = baixar(f"{sigla}-{q}.json", MALHA.format(alvo=f"estados/{u['cod']}", nivel="municipio", q=q))
        fc = preparar(g, 3, str)
        tam = escrever_js(PASTA_DADOS / "geo" / f"{sigla.lower()}.js", "GEO_UF", fc, ORIGEM)
        total += len(fc["features"])
        print(f"  {sigla}: {len(fc['features'])} municípios, malha {q}, {tam / 1e3:.0f} KB")

    g = baixar("estados.json", MALHA.format(alvo="paises/BR", nivel="UF", q="minima"))
    fc = preparar(g, 2, lambda c: SIGLA_POR_COD[c])
    tam = escrever_js(PASTA_DADOS / "geo" / "estados.js", "GEO_ESTADOS", fc, ORIGEM)
    print(f"  estados: {len(fc['features'])}, {tam / 1e3:.0f} KB")

    g = baixar("br-municipios.json", MALHA.format(alvo="paises/BR", nivel="municipio", q="minima"))
    fc = preparar(g, 2, str)
    tam = escrever_js(PASTA_DADOS / "geo" / "br-municipios.js", "GEO_BR_MUNICIPIOS", fc, ORIGEM)
    print(f"  Brasil: {len(fc['features'])} municípios, {tam / 1e3:.0f} KB")
    print(f"OK: {total} municípios nas malhas estaduais")


if __name__ == "__main__":
    main()
