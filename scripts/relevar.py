"""Actualiza src/data/web.json con los datos públicos de belgrano.com.ar.

Uso:  python scripts/relevar.py
Solo lee páginas públicas. Las noticias no se guardan: la web las pide en vivo a la API del sitio.
"""
import html
import json
import os
import re
import time
import urllib.request

BASE = 'https://belgrano.com.ar'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'web.json')


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read().decode('utf-8', 'replace')


def main_of(s):
    m = re.search(r'<main.*?</main>', s, re.S)
    return m.group(0) if m else s


def text(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def squad(page, kind):
    """Recorre las tarjetas respetando los títulos de puesto."""
    s = main_of(get(f'{BASE}/{page}/'))
    out, seen, pos = [], set(), ''
    token = re.compile(
        r'<h[1-4][^>]*>(?P<h>.*?)</h[1-4]>'
        r'|<div class="card[^"]*"[^>]*url\(\'(?P<img>[^\']+)\'\)[^>]*>\s*<p class="number">(?P<n>[^<]*)</p>(?P<body>.*?)</div>\s*</div>\s*</div>',
        re.S,
    )
    for m in token.finditer(s):
        if m.group('h') is not None:
            t = text(m.group('h'))
            if re.match(r'(Arquer|Defensor|Mediocamp|Delanter)', t):
                pos = {'A': 'Arqueros', 'D': 'Defensores', 'M': 'Mediocampistas'}.get(t[0], t) if kind == 'jugador' else t
                if t.startswith('Delanter'):
                    pos = 'Delanteros' if kind == 'jugador' else 'Delanteras'
            continue
        b = m.group('body')
        slug = re.search(rf'/{kind}/([^/"]+)/', b)
        slug = slug.group(1) if slug else ''
        if slug in seen:
            continue
        seen.add(slug)
        name = re.search(r'class="name">(.*?)</p>', b, re.S)
        last = re.search(r'class="lastname">(.*?)</p>', b, re.S)
        out.append({'slug': slug, 'n': text(m.group('n')), 'name': text(name.group(1)) if name else '', 'last': text(last.group(1)) if last else '', 'pos': pos, 'img': m.group('img')})
    for p in out:
        if not p['slug']:
            continue
        try:
            t = text(main_of(get(f"{BASE}/{kind}/{p['slug']}/")))
        except Exception as e:  # una ficha caída no frena el resto
            print('!', p['slug'], e)
            continue
        for key, rx in (('pj', r'(\d+) Partidos jugados'), ('as', r'(\d+) Asistencias'), ('g', r'(\d+) Goles'), ('born', r'Fecha de nacimiento: ([\d/]+)'), ('h', r'Altura: ([\d,\.]+)'), ('nat', r'Nacionalidad: (.+?) Fecha'), ('from', r'Procedencia: (.+?)(?: Más | Valla| \d|$)')):
            m = re.search(rx, t)
            if m:
                p[key] = m.group(1).strip()[:40]
        time.sleep(0.15)
    return out


def fixture():
    s = main_of(get(f'{BASE}/fixture/'))
    out = []
    for t in re.finditer(r'<table[^>]*data-league="([^"]+)"[^>]*>(.*?)</table>', s, re.S):
        rows = []
        for r in re.finditer(r'<tr class="tr-information[^"]*">(.*?)</tr>', t.group(2), re.S):
            c = r.group(1)
            cell = lambda k: text((re.search(rf'class="{k}"[^>]*>(.*?)</td>', c, re.S) or [None, ''])[1])
            logo = re.search(r'(?:data-src-img|src)="(https?://[^"]+)"', c)
            rows.append({'date': cell('td-date'), 'time': cell('td-time'), 'where': cell('td-local'), 'rival': cell('td-team'), 'res': cell('td-result'), 'logo': logo.group(1) if logo else ''})
        for r in rows:
            if r['rival'] == 'Huracán' and r['date'].endswith('04/08/2026'):
                r['date'] = 'vie 04/09/2026'  # error de carga en el sitio del club
        out.append({'league': html.unescape(t.group(1)), 'rows': rows})
    return out


def sedes():
    terms = {t['id']: html.unescape(t['name']) for t in json.loads(get(f'{BASE}/wp-json/wp/v2/ubicacion_sede?per_page=100'))}
    out, page = [], 1
    while True:
        try:
            d = json.loads(get(f'{BASE}/wp-json/wp/v2/sede?per_page=100&page={page}&_fields=title,ubicacion_sede'))
        except Exception:
            break
        if not d:
            break
        for x in d:
            out.append({'name': html.unescape(x['title']['rendered']), 'area': [terms.get(i, '') for i in x.get('ubicacion_sede', [])]})
        if len(d) < 100:
            break
        page += 1
    return out


def videos():
    s = get(f'{BASE}/wp-json/wp/v2/video?per_page=12&_embed=1')
    out = []
    for v in json.loads(s):
        try:
            img = v['_embedded']['wp:featuredmedia'][0]['source_url']
        except Exception:
            img = ''
        out.append({'title': html.unescape(v['title']['rendered']), 'date': v['date'][:10], 'link': v['link'], 'img': img})
    return out


if __name__ == '__main__':
    data = {
        'updated': time.strftime('%Y-%m-%d'),
        'masculino': squad('profesional-masculino', 'jugador'),
        'femenino': squad('profesional-femenino', 'jugadora'),
        'fixture': fixture(),
        'sedes': sedes(),
        'videos': videos(),
    }
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print({k: (len(v) if isinstance(v, list) else v) for k, v in data.items()})
