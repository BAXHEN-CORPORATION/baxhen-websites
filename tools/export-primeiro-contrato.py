"""Export the reviewed private prototype into the same static cluster layout as leiloes.

Run with the prototype serving at --source; generated HTML is the public source.
Only the small first-party app.js handles forms and the browser-local CV editor.
"""
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlsplit, urlunsplit
import argparse, json, shutil
from bs4 import BeautifulSoup, Doctype

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--source', default='http://127.0.0.1:5173')
parser.add_argument('--prototype', type=Path, default=Path(r'C:/Users/Leonardo/Documents/ChatGPT/AI Challenge/sites/primeiro-contrato'))
args = parser.parse_args()
OUT = ROOT / 'public/primeiro-contrato'
OUT.mkdir(parents=True, exist_ok=True)
PREFIX = '/primeiro-contrato'
ORIGIN = 'https://www.baxhen.com'
OLD = 'https://primeiro-contrato-pt.cozysnapdragon8.chatgpt.site'
SLUGS = ['', 'curriculo', 'curriculo-simples', 'exemplos-de-curriculo', 'curriculo-sem-experiencia', 'curriculo-para-estagio', 'curriculo-online-gratis', 'curriculo-europass', 'diario-de-estagio', 'revisao-curriculo', 'app-diario-profissional', 'privacidade', 'sobre']

def local_url(value):
    value = value.replace(OLD, ORIGIN + PREFIX)
    if value.startswith('/') and not value.startswith('//'):
        value = PREFIX + value
    split = urlsplit(value)
    if (not split.netloc or split.netloc == 'www.baxhen.com') and split.path.startswith(PREFIX):
        value = urlunsplit((split.scheme, split.netloc, split.path.rstrip('/'), split.query, split.fragment))
    return value

def rewrite_json(value):
    if isinstance(value, dict): return {k: rewrite_json(v) for k, v in value.items()}
    if isinstance(value, list): return [rewrite_json(v) for v in value]
    if isinstance(value, str) and value.startswith(OLD): return local_url(value)
    return value

pages = []
for slug in SLUGS:
    source = urlopen(args.source + '/' + (slug + '/' if slug else '')).read().decode('utf-8')
    soup = BeautifulSoup(source, 'html.parser')
    for item in list(soup.contents):
        if isinstance(item, Doctype): item.extract()
    for tag in list(soup.find_all('script')):
        if tag.get('type') == 'application/ld+json': tag.string = json.dumps(rewrite_json(json.loads(tag.string)), ensure_ascii=False).replace('<', '\\u003c')
        else: tag.decompose()
    for link in list(soup.find_all('link')):
        if any(x in (link.get('rel') or []) for x in ['stylesheet', 'modulepreload', 'preload']): link.decompose()
    for tag in soup.find_all(True):
        for attr in ['href', 'src']:
            if tag.has_attr(attr): tag[attr] = local_url(tag[attr])
        if tag.name == 'meta' and isinstance(tag.get('content'), str) and tag['content'].startswith(OLD): tag['content'] = local_url(tag['content'])
        for attr in list(tag.attrs):
            if attr.startswith('data-rsc') or attr.startswith('data-vinext'): del tag[attr]
    soup.find('meta', attrs={'name': 'robots'})['content'] = 'noindex, follow' if slug == 'privacidade' else 'index, follow'
    css = soup.new_tag('link', rel='stylesheet', href=PREFIX + '/style-r001.css')
    soup.head.append(css)
    script = soup.new_tag('script', src=PREFIX + '/app-r001.js', defer='')
    soup.head.append(script)
    for brand in soup.select('.brand small'): brand.string = 'Baxhen · O teu percurso, com provas.'
    for footer in soup.select('.footer-links')[-1:]:
        link = soup.new_tag('a', href='https://whop.com/baxhen-project/')
        link.string = 'Produtos da Baxhen no Whop'
        footer.append(link)
    for downloads in soup.select('.downloads-list'):
        extra = BeautifulSoup('<div class="small-note whop-links"><p>Também podes obter estes materiais gratuitos no Whop da Baxhen, com anexos individuais. O Whop pode pedir uma conta. Os downloads diretos acima continuam disponíveis sem inscrição.</p><p><a href="https://whop.com/baxhen-project/kit-cv-estudantes-portugal-gratuito">Kit de CV no Whop</a> · <a href="https://whop.com/baxhen-project/diario-evidencias-estagio-gratuito">Diário do estágio no Whop</a></p></div>', 'html.parser')
        downloads.insert_after(extra)
    for form in soup.select('.waitlist-form'):
        interest = 'voice-app' if slug == 'app-diario-profissional' else 'cv-review'
        form['data-interest'] = interest
        form['method'] = 'post'
        form['action'] = PREFIX + '/api/waitlist'
        for old in list(form.select('input[type="checkbox"]')): old.decompose()
        checkbox = form.select_one('[role="checkbox"]')
        native = soup.new_tag('input', type='checkbox', id='consent-' + interest, attrs={'name': 'consent', 'required': '', 'class': 'native-consent', 'aria-describedby': 'consent-info-' + interest})
        if checkbox: checkbox.replace_with(native)
        form.select_one('button[type="submit"]')['disabled'] = ''
        status = soup.new_tag('p', attrs={'class': 'small-note', 'role': 'alert', 'data-form-error': ''})
        form.append(status)
    for paragraph in list(soup.find_all('p')):
        text = paragraph.get_text(' ', strip=True)
        if text.startswith('Este navegador pode guardar uma chave de gestão'):
            container = paragraph.parent
            container.clear()
            container['data-manage-interests'] = ''
        elif text.startswith('As inscrições são guardadas numa base de dados do projeto'):
            paragraph.string = 'As inscrições são guardadas na base de dados PostgreSQL privada do projeto Baxhen, através do serviço Payload e do alojamento já utilizado pela Baxhen. A coleção de armazenamento não permite leitura ou alteração pública. Não usamos ferramentas de publicidade ou análise de marketing nesta versão. Há contadores temporários de segurança, com representações resumidas do e-mail e, quando disponibilizado pelo alojamento, do endereço de ligação, para limitar submissões abusivas. Estes contadores não são usados para marketing.'
    for builder in soup.select('.builder'):
        for button, action in zip(builder.select('.actions button'), ['print', 'download', 'clear']): button['data-cv-action'] = action
    canonical = ORIGIN + PREFIX + ('/' + slug if slug else '')
    soup.find('link', rel='canonical')['href'] = canonical
    og_url = soup.find('meta', property='og:url')
    if og_url: og_url['content'] = canonical
    else: soup.head.append(soup.new_tag('meta', property='og:url', content=canonical))
    html = '<!doctype html>\n' + str(soup)
    assert OLD not in html and '/api/waitlist/' not in html
    target = OUT / slug / 'index.html' if slug else OUT / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding='utf-8')
    pages.append({'slug': slug, 'url': canonical, 'title': soup.title.get_text(), 'indexable': slug != 'privacidade'})

compiled_css = list((args.prototype / 'dist/client/_next/static/css').glob('*.css'))
assert len(compiled_css) == 1, 'Expected one verified stylesheet'
style = compiled_css[0].read_text(encoding='utf-8')
style += '\n.native-consent{appearance:auto;width:20px!important;height:20px;flex-shrink:0;accent-color:#087f77;margin-top:3px}.whop-links a{text-decoration:underline;color:#087f77}.form-box [role=alert]:empty{display:none}.success-box a{overflow-wrap:anywhere}\n'
(OUT / 'style-r001.css').write_text(style, encoding='utf-8')
shutil.copytree(args.prototype / 'public/downloads', OUT / 'downloads', dirs_exist_ok=True)
for name in ['favicon.svg', 'primeiro-contrato-social.png']: shutil.copy2(args.prototype / 'public' / name, OUT / name)
sitemap = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join('<url><loc>' + p['url'] + '</loc><lastmod>2026-12-09</lastmod></url>' for p in pages if p['indexable']) + '</urlset>'
(OUT / 'sitemap.xml').write_text(sitemap, encoding='utf-8')
(ROOT / 'docs/primeiro-contrato.json').write_text(json.dumps({'project': 'Baxhen · Primeiro Contrato', 'public_url': ORIGIN + PREFIX, 'pages': pages, 'source': 'Reviewed Primeiro Contrato prototype; original fictional examples and free downloads preserved', 'keyword_scope': 'Volumes from the supplied CSV were not re-measured for Portugal', 'storage': 'Existing private Payload PostgreSQL KV namespace primeiro-contrato:v1:', 'contact': 'baxhentech@gmail.com', 'whop': ['https://whop.com/baxhen-project/kit-cv-estudantes-portugal-gratuito', 'https://whop.com/baxhen-project/diario-evidencias-estagio-gratuito']}, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'pages': len(pages), 'indexable_pages': sum(p['indexable'] for p in pages), 'output': str(OUT)}))
