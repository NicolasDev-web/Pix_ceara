"""
Gera as páginas a partir dos modelos em scripts/modelos/:
    site/index.html        página do Brasil (modelos/brasil.html)
    site/<uf>/index.html   uma por estado (modelos/estado.html)

    python3 scripts/gerar_paginas.py

Rode depois de scripts/coletar_dados.py. Só troca nomes e metadados: os números e os títulos
das cenas são calculados no navegador (site/js/dados.js e site/js/narrativa.js), a partir dos dados.
"""
import html
import unicodedata

from comum import PASTA_DADOS, PASTA_SITE, RAIZ, REGIOES, UFS, ler_js

URL_SITE = "https://nicolasdev-web.github.io/Pix_ceara/"
MODELO = RAIZ / "scripts" / "modelos" / "estado.html"
MODELO_BR = RAIZ / "scripts" / "modelos" / "brasil.html"
MODELO_TOPO = RAIZ / "scripts" / "modelos" / "topo.html"
NUM = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"]
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]


def formas(u):
    art = u["artigo"]
    return {
        "o": f"{art} {u['nome']}" if art else u["nome"],
        "no": f"{ {'o': 'no', 'a': 'na', '': 'em'}[art]} {u['nome']}",
        "do": f"{ {'o': 'do', 'a': 'da', '': 'de'}[art]} {u['nome']}",
    }


def reais_aprox(v):
    if v >= 2e12:
        return f"R$ {v / 1e12:.1f} trilhões".replace(".", ",")
    if v >= 1e12:
        return f"R$ {v / 1e12:.1f} trilhão".replace(".", ",")
    return f"R$ {v / 1e9:.0f} bilhões" if v >= 2e9 else f"R$ {v / 1e6:.0f} milhões"


def sem_acento(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).lower()


def montar_topo(nav, base, atual=None):
    """Barra fixa: menu dos estados por região, setas (só nos estados) e atalhos para as partes.

    data-pagina marca os links que site/js/topo.js completa com a cena em que o leitor está.
    """
    def link(sigla, conteudo, extra=""):
        marca = ' aria-current="page"' if sigla == atual else ""
        return f'<a href="{base}{sigla.lower()}/" data-pagina{marca}{extra}>{conteudo}</a>'

    regioes = []
    for k, regiao in REGIOES.items():
        itens = "".join(
            f'<li data-uf="{s}" data-nome="{html.escape(nome)}">{link(s, f"<b>{s}</b> {html.escape(nome)}")}</li>'
            for s, nome in nav if UFS[s]["regiao"] == k
        )
        regioes.append(f'<section><h2>{regiao}</h2><ul>{itens}</ul></section>')

    setas = ""
    if atual:
        i = [s for s, _ in nav].index(atual)
        (ant, nome_ant), (prox, nome_prox) = nav[i - 1], nav[(i + 1) % len(nav)]
        seta_ant = link(ant, f'<span aria-hidden="true">‹</span> {ant}', f' title="{html.escape(nome_ant)}" aria-label="Estado anterior: {html.escape(nome_ant)}"')
        seta_prox = link(prox, f'{prox} <span aria-hidden="true">›</span>', f' title="{html.escape(nome_prox)}" aria-label="Próximo estado: {html.escape(nome_prox)}"')
        setas = f'<span class="topo-setas">{seta_ant}{seta_prox}</span>'

    trocas = {
        "{{TOPO_PIX}}": f"Pix {formas(UFS[atual])['no'].split(' ', 1)[0]}" if atual else "Pix no",
        "{{TOPO_NOME}}": html.escape(UFS[atual]["nome"]) if atual else "Brasil",
        "{{TOPO_SETAS}}": setas,
        # o ranking dos estados só existe na página do Brasil
        "{{TOPO_RANKING}}": "" if atual else '<a href="#cena=ranking" data-cenas="ranking">Ranking</a>\n      ',
        "{{TOPO_BRASIL}}": f'<a href="{base or "./"}" data-pagina{"" if atual else " aria-current=\"page\""}>Brasil, visão geral</a>',
        "{{TOPO_REGIOES}}": "\n      ".join(regioes),
    }
    topo = MODELO_TOPO.read_text(encoding="utf-8").strip()
    for k, v in trocas.items():
        topo = topo.replace(k, v)
    return topo


def main():
    modelo = MODELO.read_text(encoding="utf-8")
    nav = []
    for sigla, u in sorted(UFS.items(), key=lambda kv: sem_acento(kv[1]["nome"])):
        nav.append((sigla, u["nome"]))

    for sigla, u in UFS.items():
        d = ler_js(PASTA_DADOS / "uf" / f"{sigla.lower()}.js")
        meses, parciais = d["meses"], set(d["meses_parciais"])
        ref = len(meses) - 1
        while meses[ref] in parciais:
            ref -= 1
        ini = 0
        while meses[ini] in parciais:
            ini += 1
        anos = NUM[round((ref - ini + 1) / 12)]
        ms = d["municipios"]
        total = sum(m["rec"][ref] or 0 for m in ms)
        cap = next(m for m in ms if m["id"] == u["capital"])
        f = formas(u)
        a, mm = meses[ref].split("-")
        mes = f"{MESES[int(mm) - 1]} de {a}"
        n = len(ms)

        if n > 1:
            descricao = f"{anos.capitalize()} anos de Pix nos {n} municípios {f['do']}: onde o dinheiro se concentra, onde o hábito se espalhou e como o comércio entrou."
            resumo = (f"Esta reportagem usa JavaScript para desenhar os mapas e gráficos. O texto principal: {f['o']} recebeu cerca de "
                      f"{reais_aprox(total)} por Pix em {mes}, {round(100 * cap['rec'][ref] / total)}% em {u['cap_frase']}.")
        else:
            descricao = f"{anos.capitalize()} anos de Pix {f['no']}: quanto cresceu, quem usa e como o comércio entrou."
            resumo = f"Esta reportagem usa JavaScript para desenhar os mapas e gráficos. O texto principal: {f['o']} recebeu cerca de {reais_aprox(total)} por Pix em {mes}."
        titulo = f"Como {f['o']} usa o Pix"
        url = f"{URL_SITE}{sigla.lower()}/"
        links = "".join(
            f'<li><a href="../{s.lower()}/"{" aria-current=\"page\"" if s == sigla else ""}>{html.escape(nome)}</a></li>'
            for s, nome in nav
        )
        trocas = {
            "{{TITULO}}": html.escape(titulo),
            "{{DESCRICAO}}": html.escape(descricao),
            "{{URL}}": url,
            # o pôster do vídeo só existe para o Ceará
            "{{OG_IMAGEM}}": f'<meta property="og:image" content="{URL_SITE}video/poster.jpg">\n' if sigla == "CE" else "",
            "{{VIDEO}}": '<a href="{{BASE}}video/">Assista ao teaser de 24 segundos</a>.<br>\n      ' if sigla == "CE" else "",
            "{{TOPO}}": montar_topo(nav, "../", sigla),
            "{{H1}}": f"Como {html.escape(f['o'])} usa o <em>Pix</em>",
            "{{DO_UF}}": html.escape(f["do"]),
            "{{NAV_ESTADOS}}": links,
            "{{NOSCRIPT}}": html.escape(resumo),
            "{{uf}}": sigla.lower(),
        }
        pagina = modelo
        for k, v in trocas.items():
            pagina = pagina.replace(k, v)
        pagina = pagina.replace("{{BASE}}", "../")
        assert "{{" not in pagina, f"{sigla}: marcador sem valor"
        destino = PASTA_SITE / sigla.lower() / "index.html"
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(pagina, encoding="utf-8")
    print(f"OK: {len(UFS)} páginas de estado em site/<uf>/index.html")
    gerar_brasil(nav)


def gerar_brasil(nav):
    import json
    d = ler_js(PASTA_DADOS / "brasil.js")
    meses, parciais = d["meses"], set(d["meses_parciais"])
    ref = max(i for i, m in enumerate(meses) if m not in parciais)
    ini = min(i for i, m in enumerate(meses) if m not in parciais)
    anos = NUM[round((ref - ini + 1) / 12)]
    total = sum(u["rec"][ref] or 0 for u in d["ufs"])
    milhar = f"{sum(u['n'] for u in d['ufs']):,}".replace(",", ".")
    a, mm = meses[ref].split("-")
    nomes = {s: n_ for s, n_ in nav}
    trocas = {
        "{{TITULO}}": "Como o Brasil usa o Pix",
        "{{DESCRICAO}}": html.escape(f"{anos.capitalize()} anos de Pix nos 27 estados e nas {milhar} cidades do Brasil: onde o dinheiro se concentra, onde o hábito se espalhou e como o comércio entrou."),
        "{{URL}}": URL_SITE,
        "{{TOPO}}": montar_topo(nav, ""),
        "{{CODIGOS_UF}}": json.dumps({str(u["cod"]): s.lower() for s, u in UFS.items()}),
        "{{GRADE_UFS}}": "".join(f'<li><a href="{s.lower()}/" title="{html.escape(nome)}">{s}</a></li>' for s, nome in nav),
        "{{NAV_ESTADOS}}": "".join(f'<li><a href="{s.lower()}/">{html.escape(nome)}</a></li>' for s, nome in nav),
        "{{NOSCRIPT}}": html.escape(f"Esta reportagem usa JavaScript para desenhar os mapas e gráficos. O texto principal: o Brasil recebeu cerca de {reais_aprox(total)} por Pix em {MESES[int(mm) - 1]} de {a}. Escolha um estado na lista do rodapé."),
    }
    pagina = MODELO_BR.read_text(encoding="utf-8")
    for k, v in trocas.items():
        pagina = pagina.replace(k, v)
    assert "{{" not in pagina, "brasil: marcador sem valor"
    (PASTA_SITE / "index.html").write_text(pagina, encoding="utf-8")
    print("OK: página do Brasil em site/index.html")


if __name__ == "__main__":
    main()
