from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen
from hashlib import sha256
import argparse, json, xml.etree.ElementTree as ET
from bs4 import BeautifulSoup

parser = argparse.ArgumentParser()
parser.add_argument('--base')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
cluster = root / 'public/primeiro-contrato'
metadata = json.loads((root / 'docs/primeiro-contrato.json').read_text(encoding='utf-8'))
links = 0
report = []
for page in metadata['pages']:
    raw = (cluster / page['slug'] / 'index.html').read_text(encoding='utf-8')
    if args.base:
        response = urlopen(args.base.rstrip('/') + '/primeiro-contrato' + ('/' + page['slug'] if page['slug'] else ''))
        assert response.status == 200
        raw = response.read().decode('utf-8')
        assert 'noindex' not in response.headers.get('X-Robots-Tag', '').lower() or not page['indexable']
    soup = BeautifulSoup(raw, 'html.parser')
    assert raw.lower().count('<!doctype html>') == 1
    assert len(soup.find_all('h1')) == 1, page['slug']
    ids = [tag['id'] for tag in soup.select('[id]')]
    assert len(ids) == len(set(ids)), page['slug']
    assert soup.find('link', rel='canonical')['href'] == page['url']
    assert soup.find('meta', attrs={'name': 'robots'})['content'] == ('index, follow' if page['indexable'] else 'noindex, follow')
    assert soup.find('script', src='/primeiro-contrato/app-r001.js')
    assert not soup.select('script[type=module]')
    assert 'cozysnapdragon8' not in raw and '/_next/' not in raw
    for form in soup.select('.waitlist-form'):
        assert len(form.select('input[type=checkbox][required]')) == 1
        assert form['method'] == 'post' and form.select_one('button[type=submit]').has_attr('disabled')
    for script in soup.select('script[type="application/ld+json"]'):
        data = json.loads(script.string)
        assert data['author']['name'] == 'Baxhen'
        assert data['mainEntityOfPage'] == page['url']
    for anchor in soup.select('a[href]'):
        parsed = urlsplit(anchor['href'])
        if parsed.path.startswith('/primeiro-contrato') and not parsed.netloc:
            path = parsed.path.removeprefix('/primeiro-contrato').strip('/')
            target = cluster / path
            if not target.suffix: target /= 'index.html'
            assert target.is_file(), (page['slug'], anchor['href'])
            if parsed.fragment and target.suffix == '.html':
                target_soup = BeautifulSoup(target.read_text(encoding='utf-8'), 'html.parser')
                assert target_soup.find(id=parsed.fragment), (page['slug'], anchor['href'])
            links += 1
    report.append({'url': page['url'], 'indexable': page['indexable'], 'words': len(soup.get_text().split())})
ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
urls = [tag.text for tag in ET.parse(cluster / 'sitemap.xml').findall('.//s:loc', ns)]
assert len(urls) == 12 and len(urls) == len(set(urls))
assert all('/privacidade' not in url for url in urls)
for asset in ['app-r001.js', 'style-r001.css', 'favicon.svg', 'primeiro-contrato-social.png', 'downloads/modelo-cv-estudante.docx', 'downloads/exemplo-cv-estudante.pdf', 'downloads/checklist-cv.pdf', 'downloads/diario-evidencias-estagio.pdf']:
    content = (cluster / asset).read_bytes()
    assert content
    if args.base:
        response = urlopen(args.base.rstrip('/') + '/primeiro-contrato/' + asset)
        assert response.status == 200
        assert sha256(response.read()).digest() == sha256(content).digest(), asset
result = {'pages': report, 'internal_links_checked': links, 'sitemap_urls': len(urls), 'assets_verified': 8, 'http_base': args.base}
(root / 'docs/primeiro-contrato-validation.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'pages': len(report), 'internal_links_checked': links, 'sitemap_urls': len(urls), 'assets_verified': 8, 'http_base': args.base}))
