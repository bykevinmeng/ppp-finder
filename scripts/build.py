"""Build the three pages from their templates and the JSON files in data/, and the
Apps Script backend (apps-script/Code.gs) from apps-script/Code.template.gs.

    index.html   the finder families use              (from template.html)
    update.html  the form sites use to send updates   (from src/update.html)
    admin.html   the Parent Possible staff screen     (from src/admin.html)

Usage (from the repo root):
    python3 scripts/clean.py "Site Update 2025-26.xlsx" > data/sites.json
    python3 scripts/build.py

Code.gs needs apps-script/config.json (not committed, since it holds email
addresses). Copy apps-script/config.example.json to start one.
"""
import hashlib
import json
import os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(os.path.join(root, p), encoding='utf-8').read()

sites = read('data/sites.json')
counties = read('data/co_counties.json')
fill = {
    '__SITES__': sites,
    '__MAP__': counties,
    '__ZIPS__': read('data/co_zips.json'),
    '__COUNTY_NAMES__': json.dumps(sorted(c['n'] for c in json.loads(counties))),
    # Changes whenever the site list changes, so the staff screen can tell when its saved edits are based on an older list.
    '__DATA_VERSION__': hashlib.sha1(sites.encode('utf-8')).hexdigest()[:10],
    '__SHARED__': read('src/shared.js'),
    '__BASE_CSS__': read('src/base.css'),
    # The Google Apps Script web app that receives "I'm interested" requests.
    '__FORM_URL__': os.environ.get('FORM_URL', read('apps-script/form-url.txt').strip()),
}

for source, target in (('template.html', 'index.html'), ('src/update.html', 'update.html'), ('src/admin.html', 'admin.html')):
    body = read(source)
    for key, value in fill.items():
        body = body.replace(key, value)
    page = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            '</head>\n<body>\n' + body + '\n</body>\n</html>\n')
    with open(os.path.join(root, target), 'w', encoding='utf-8') as f:
        f.write(page)
    print('Wrote ' + target)

# Apps Script backend: the server keeps its own site -> email list, so the form
# can only ever email the sites in data/sites.json. Sites are looked up by their
# stable key, since ids shift when staff add or remove a listing. An email marked
# as bouncing on the staff screen is left out, so those requests go to Parent Possible.
cfg_path = os.path.join(root, 'apps-script/config.json')
if os.path.exists(cfg_path):
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    backend_sites = {s['key']: {'name': s['name'], 'program': s['program'],
                                'email': '' if s.get('emailBounced') else s['email']}
                     for s in json.loads(sites)}
    gs = (read('apps-script/Code.template.gs')
          .replace('__TEST_EMAIL__', cfg['test_email'])
          .replace('__INTAKE_EMAIL__', cfg['intake_email'])
          .replace('__SITES__', json.dumps(backend_sites, indent=2, ensure_ascii=False)))
    with open(os.path.join(root, 'apps-script/Code.gs'), 'w', encoding='utf-8') as f:
        f.write(gs)
    print('Wrote apps-script/Code.gs')
else:
    print('Skipped apps-script/Code.gs (no apps-script/config.json)')
