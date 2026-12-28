"""Gera o ZIP da extensão para enviar à Chrome Web Store.

Uso: python3 loja/empacotar.py [arquivo.zip]

O pacote é a pasta dist/ com duas diferenças:
- a extensão só funciona nos endereços de HOSTS (em dist/ ela aceita todo .br e .org);
- ficam de fora os arquivos que ela não usa.
"""
import json
import re
import sys
import zipfile
from pathlib import Path

HOSTS = ['*.seibahia.ba.gov.br']
FORA = {
    'ALTERACOES-1.6.3.md',
    'background.js',
    'jsconfig.json',
    'icons/icon-16.png',
    'icons/icon-32.png',
    'icons/icon-48.png',
    'icons/icon-128.png',
    'icons/icon-256.png',
}

# A Chrome Web Store recusa pacote que possa buscar código fora dele.
CODIGO_DE_FORA = {
    'endereço de CDN': r'jsdelivr|unpkg|cdnjs',
    'script de outro site': r'<script[^>]{0,80}src\s*=\s*[\\"\']*(?:https?:)?//',
    'importScripts montado em texto': r'[`\'"]importScripts\(',
    'import() montado em texto': r'[`\'"](?:await )?import\(["\']?\$\{',
    'texto executado como função': r'new Function\(\$|Function\("r"',
    'script criado por JSONP': r'createElement\("script"\);\w+\.type="text/javascript",\w+\.src=',
}

DIST = Path(__file__).resolve().parent.parent / 'dist'


def restringir(padroes):
    """Troca *://*.br/caminho por *://HOST/caminho. Os demais endereços saem."""
    saida = []
    for padrao in padroes:
        achado = re.fullmatch(r'\*://\*\.br(/.*)', padrao)
        if achado:
            saida += [f'*://{host}{achado[1]}' for host in HOSTS]
    return list(dict.fromkeys(saida))


def manifesto():
    dados = json.loads((DIST / 'manifest.json').read_text(encoding='utf-8'))
    for script in dados['content_scripts']:
        script['matches'] = restringir(script['matches'])
        if 'exclude_matches' in script:
            script['exclude_matches'] = restringir(script['exclude_matches'])
            if not script['exclude_matches']:
                del script['exclude_matches']
        if not script['matches']:
            sys.exit('Um content_script ficou sem endereço. Confira o manifest.json.')
    for recurso in dados['web_accessible_resources']:
        recurso['matches'] = [f'*://{host}/*' for host in HOSTS]
        recurso['resources'] = [r for r in recurso['resources'] if r not in FORA]
    return dados


def conferir_codigo(arquivos):
    problemas = []
    for arquivo in arquivos:
        if arquivo.suffix not in {'.js', '.mjs', '.html'}:
            continue
        texto = arquivo.read_text(encoding='utf-8', errors='replace')
        for nome, padrao in CODIGO_DE_FORA.items():
            if re.search(padrao, texto, re.I):
                problemas.append(f'{arquivo.relative_to(DIST)}: {nome}')
    if problemas:
        sys.exit('O pacote pode buscar código de fora:\n  ' + '\n  '.join(problemas))


def main():
    dados = manifesto()
    destino = Path(sys.argv[1] if len(sys.argv) > 1 else f"sei-amargosa-{dados['version']}-loja.zip")
    arquivos = {a.relative_to(DIST).as_posix(): a for a in sorted(DIST.rglob('*')) if a.is_file()}
    arquivos = {nome: a for nome, a in arquivos.items() if nome != 'manifest.json' and nome not in FORA}
    conferir_codigo(arquivos.values())
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as pacote:
        pacote.writestr('manifest.json', json.dumps(dados, ensure_ascii=False, indent=2))
        for nome, arquivo in arquivos.items():
            pacote.write(arquivo, nome)
    print(f'{destino} ({destino.stat().st_size / 1e6:.1f} MB)')


if __name__ == '__main__':
    main()
