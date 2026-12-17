#!/usr/bin/env python3
"""Apply imported immutable images for explicitly selected application components.
Pinned additive migrations require a verified daily backup; never reset or restore
production data. Old withdrawn-content images must pass the canary contract.
"""
import argparse
import copy
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import uuid
import xml.etree.ElementTree as ET
from urllib.parse import urlparse
import frontend_image_cache
from component_lifecycle import active_components, retired_admin
from storage_policy import working_space
from frontend_html import frontend_html_probe
from acquisition_continuity import acquisition_continuity_probe
from procurement_approval import BILINGUAL_SCOPE_SHA256, PARTS_SCOPE_SHA256, ENGLISH_PARTS_PATH, ENGLISH_EQUIPMENT_PATH, APPROVED_PATHS as APPROVED_PROCUREMENT_PATHS, APPROVAL_SHA256 as PROCUREMENT_APPROVAL_SHA256, CURRENT_APPROVAL_SHA256 as CURRENT_PROCUREMENT_APPROVAL_SHA256, SCOPE_FIELD, normalize_procurement, resolve_approval_sha
from approved_procurement_continuity import approved_procurement_probe

IMAGE = re.compile(r'^sha256:[0-9a-f]{64}$')
SHA = re.compile(r'^[0-9a-f]{40}$')
DIGEST = re.compile(r'^[0-9a-f]{64}$')
SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
PROTECTED = ['postgres', 'backend', 'admin', 'nginx']
SCOPE = 'news-products-services-company-reviewed-cases'
# Owner-approved public case pages. Must match frontend/src/lib/cases/public-case-allowlist.ts.
APPROVED_CASES = {
    'zh': [
        'fork-long-bar-batch-quench',
        'fork-pipe-flange-solution-treatment',
        'fork-copper-wire-four-chamber-annealing',
        'fork-gas-pipe-fittings-trial-scope',
        'fork-gas-furnaces-enclosed-cooling-boxes',
        'fork-copper-coil-annealing-proposal',
        'fork-alloy-bar-quenching-proposal',
        'fork-gas-fired-pipe-solution-furnace',
        'bright-quench-design',
        'crankshaft-annual-output',
        'cylinder-liner-solution-aging',
        'fastener-mesh-belt-quenching-carburizing',
        'stainless-strip-annealing-supply-scope',
        'overseas-austemper',
        'overseas-oil-quench',
        'roller-belt-cooling-water-supply',
        'roller-belt-stage-output',
        'standard-parts-capacity',
        'steering-forgings',
    ],
    'en': [
        'fork-alloy-bar-quenching-proposal',
        'fork-copper-coil-annealing-proposal',
        'fork-copper-wire-four-chamber-annealing',
        'fork-gas-fired-pipe-solution-furnace',
        'fork-gas-furnaces-enclosed-cooling-boxes',
        'fork-gas-pipe-fittings-trial-scope',
        'fork-long-bar-batch-quench',
        'fork-pipe-flange-solution-treatment',
        'bright-quench-design',
        'crankshaft-annual-output',
        'cylinder-liner-solution-aging',
        'fastener-mesh-belt-quenching-carburizing',
        'stainless-strip-annealing-supply-scope',
        'overseas-austemper',
        'overseas-oil-quench',
        'roller-belt-cooling-water-supply',
        'roller-belt-stage-output',
        'standard-parts-capacity',
        'steering-forgings',
    ],
}
NO_CASES = {'zh': [], 'en': []}
APPROVED_GUIDES = json.loads(Path(__file__).with_name('approved-guides.json').read_text())
APPROVED_ENGLISH_GUIDES = json.loads(Path(__file__).with_name('approved-guides-en.json').read_text())
ALL_APPROVED_GUIDES = APPROVED_GUIDES + APPROVED_ENGLISH_GUIDES
# Representative unapproved drafts; they must stay private in every release state.
# A frontend test checks that each is still a draft. Replace one when it is approved.
DRAFT_CASE_PATHS = [
    '/zh/case/anonymous-tsingshan-1250-renovation',
    '/zh/case/jining-support-roller-heat-treatment-line',
    '/en/case/jining-support-roller-heat-treatment-line',
]
# Escaped or padded section names that the router still resolves to withdrawn
# pages; images before this release served the full pages at these addresses.
ENCODED_WITHDRAWN_PATHS = [
    '/zh/%73olutions/continuous-heat-treatment-line',
    '/zh/%61rticles/gongye-lu-baojia-canshu',
    '/zh/sol%09utions/continuous-heat-treatment-line',
    '/zh/%0Asolutions/continuous-heat-treatment-line',
    '/en/solutions%0D/continuous-heat-treatment-line',
    '/zh/art%09icles/gongye-lu-baojia-canshu',
    '/zh/solutions%20',
    '/en/solutions%1F',
    '/zh/products/%252e%252e/solutions/continuous-heat-treatment-line',
]
# Earlier frontend images that still serve withdrawn pages at those addresses.
# Only an owner-approved rollback to one of them may skip the encoded probes.
LEGACY_ENCODING_IMAGES = {
    'sha256:d8a49b0fef153e01712611d4cb8dc404cd2d804e3f34aa43426fea3127f1abb5',  # 642b7a2c
    'sha256:de534bb2b63afc7c6299089f17bc491007023539e2812da367be5f015a71f818',  # c1bda3ca, hotfix #79
}
CASE_STATES = ('open', 'closed')
PUBLIC_LIVE = ['/zh', '/en', '/zh/news', '/en/news', '/zh/inquiry', '/en/contact']
SITEMAP_NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
XHTML_NS = '{http://www.w3.org/1999/xhtml}'


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def atomic_json(path, data):
    temporary = path.with_name(path.name + '.writing')
    with temporary.open('w') as stream:
        json.dump(data, stream, ensure_ascii=False, indent=2)
        stream.write('\n')
        stream.flush()
        os.fsync(stream.fileno())
    temporary.replace(path)


NEWS_DATES = '20261213063000_preserve_english_news_dates'
PRE_DATES_IMAGE = 'sha256:1249a3718fcf129c8344f6c25aba74eec120e2821e15cfe223c4fc80bb6e584b'


def validate_manifest(value):
    if 'htmlCachePolicy' in value and value['htmlCachePolicy'] != 'no-store':
        raise ValueError('Unknown public HTML cache policy')
    admin_only = value.get('adminOnly', False)
    backend_only = value.get('backendOnly', False)
    if not isinstance(admin_only, bool) or not isinstance(backend_only, bool):
        raise ValueError('adminOnly and backendOnly must be booleans')
    if admin_only and backend_only:
        raise ValueError('Component-only release modes are mutually exclusive')
    if backend_only and ('backend' not in value or 'admin' in value or
                         value.get('image') != value.get('expectedCurrentImage')):
        raise ValueError('A backend-only release must preserve the frontend and omit admin')
    if admin_only and ('admin' not in value or 'backend' in value or
                       value.get('image') != value.get('expectedCurrentImage')):
        raise ValueError('An admin-only release must preserve the frontend and omit backend')
    if value.get('schemaVersion') != 1 or not IMAGE.fullmatch(value.get('image', '')):
        raise ValueError('Invalid release schema or immutable image identity')
    if not IMAGE.fullmatch(value.get('expectedCurrentImage', '')):
        raise ValueError('An explicit expected current image is required')
    if value.get('publicationScope') != SCOPE:
        raise ValueError('The release must retain the current withdrawal scope')
    if value.get('caseState', 'open') not in CASE_STATES:
        raise ValueError('Unknown case publication state')
    if 'approvedCases' in value:
        normalize_cases(value['approvedCases'])
    normalize_guides(value.get('approvedGuides', []))
    normalize_procurement(value.get(SCOPE_FIELD, []), value.get('procurementApprovalSha256'), require_approval=True)
    legacy = value.get('legacyEncodedPaths', False)
    if not isinstance(legacy, bool):
        raise ValueError('legacyEncodedPaths must be true or false')
    if legacy:
        approval = value.get('legacyEncodedPathsApproval')
        if not isinstance(approval, str) or not approval.strip() or len(approval) > 200:
            raise ValueError('Skipping encoded-path probes requires the recorded approval of the site owner')
        if value['image'] not in LEGACY_ENCODING_IMAGES:
            raise ValueError('Only a known earlier image may skip encoded-path probes')
    if value.get('sourceIdentity') == 'git-commit':
        if not SHA.fullmatch(value.get('sourceCommit', '')) or not DIGEST.fullmatch(value.get('archiveSha256', '')):
            raise ValueError('A Git release requires its source commit and archive hash')
    elif value.get('sourceIdentity') == 'frozen-snapshot':
        if not DIGEST.fullmatch(value.get('sourceManifestSha256', '')):
            raise ValueError('A historical release requires the original frozen source hash')
    else:
        raise ValueError('Unknown source identity')
    if 'backend' in value:
        backend = value['backend']
        if not isinstance(backend, dict) or set(backend) != {'image', 'expectedCurrentImage', 'archiveSha256'}:
            raise ValueError('Backend release requires exact image, previous image and archive hash')
        if value.get('sourceIdentity') != 'git-commit' or not all(IMAGE.fullmatch(backend[k]) for k in ['image', 'expectedCurrentImage']) or not DIGEST.fullmatch(backend['archiveSha256']):
            raise ValueError('Backend must share the reviewed Git source and use immutable images')
    if 'backendMigration' in value:
        if (not backend_only or value['backendMigration'] != NEWS_DATES or
                value['backend']['expectedCurrentImage'] != PRE_DATES_IMAGE or
                value['backend']['image'] == PRE_DATES_IMAGE):
            raise ValueError('News dates require the reviewed backend-only upgrade')
    if 'admin' in value:
        admin = value['admin']
        if not isinstance(admin, dict) or set(admin) != {'image', 'expectedCurrentImage', 'archiveSha256'}:
            raise ValueError('Admin release requires exact image, previous image and archive hash')
        if value.get('sourceIdentity') != 'git-commit' or not all(IMAGE.fullmatch(admin[k]) for k in ['image', 'expectedCurrentImage']) or not DIGEST.fullmatch(admin['archiveSha256']):
            raise ValueError('Admin must share the reviewed Git source and use immutable images')
    return value


def run(args, *, env=None, timeout=180):
    result = subprocess.run(args, text=True, capture_output=True, timeout=timeout, env=env)
    if result.returncode:
        # Docker output can include environment-derived values. Keep it out of public logs.
        raise RuntimeError('Release command failed: ' + args[0])
    return result.stdout.strip()


def inspect(services):
    return json.loads(run(['docker', 'inspect', *['corp-site-' + s for s in services]]))


def signature(rows):
    return sorted((row['Name'], row['Id'], row['Image'], row['State']['StartedAt']) for row in rows)


def assert_current(receipt, rows, expected):
    images = {row['Name'].removeprefix('/corp-site-'): row['Image'] for row in rows}
    if images['frontend'] != expected:
        raise RuntimeError('Production changed since this release was prepared')
    for service in active_components(receipt):
        if receipt['images'].get(service) != images[service]:
            raise RuntimeError('Active receipt does not match running images')
    if not all(row['State']['Running'] for row in rows):
        raise RuntimeError('A production service is not running')


def normalize_cases(value):
    """Validate a {'zh': [...], 'en': [...]} list of approved case slugs."""
    if not isinstance(value, dict) or set(value) != {'zh', 'en'}:
        raise ValueError('Approved cases must list zh and en slugs')
    for slugs in value.values():
        if not isinstance(slugs, list) or not all(isinstance(slug, str) and SLUG.fullmatch(slug) for slug in slugs):
            raise ValueError('Approved cases must be lists of case slugs')
    if not set(value['en']) <= set(value['zh']):
        raise ValueError('An English case page requires its Chinese page to be approved')
    return {'zh': sorted(set(value['zh'])), 'en': sorted(set(value['en']))}


def normalize_guides(value):
    if not isinstance(value, list) or not all(isinstance(path, str) and path in ALL_APPROVED_GUIDES for path in value):
        raise ValueError('Only explicitly approved guide paths may be released')
    return sorted(set(value))


def merge_cases(*values):
    return {locale: sorted(set().union(*(value[locale] for value in values))) for locale in ('zh', 'en')}


def case_contract(state, cases=None, *, encoded=True, withdrawn=None, guides=None, withdrawn_guides=None, guide_state="open", procurement=None, procurement_state="open"):
    """Route rules for one case state.

    'open' and 'closed' describe the image being released, with `cases` listing
    the pages it is approved to serve. 'either' is used for the currently running
    or restored image; pass the union of the live and target lists so an earlier
    or later batch is accepted. Guides outside the exact approved list, section hubs and unapproved drafts
    are private in every state. `withdrawn` lists pages the new image must no longer
    serve. `encoded` also probes percent-escaped section names.
    """
    if state not in (*CASE_STATES, 'either'):
        raise ValueError('Unknown case publication state')
    cases = normalize_cases(APPROVED_CASES if cases is None else cases)
    group, retired = [], ['/zh/solutions', '/en/solutions', '/zh/articles', '/en/articles',
                          '/zh/articles/gongye-lu-baojia-canshu',
                          '/zh/solutions/continuous-heat-treatment-line',
                          '/zh/solutions/rechuli-lu-changjia',
                          '/zh/solutions/jiangsu-gongye-lu-changjia',
                          *[path.replace('/zh/', '/en/', 1) for path in APPROVED_GUIDES]]
    for locale in ('zh', 'en'):
        slugs = cases[locale]
        if slugs:
            group += [f'/{locale}/case', *[f'/{locale}/case/{slug}' for slug in slugs]]
        else:
            retired.append(f'/{locale}/case')
    drafts = [path for path in DRAFT_CASE_PATHS if path.rsplit('/', 1)[1] not in cases[path.split('/')[1]]]
    if withdrawn:
        withdrawn = normalize_cases(withdrawn)
        drafts += [f'/{locale}/case/{slug}' for locale in ('zh', 'en') for slug in withdrawn[locale]
                   if slug not in cases[locale] and f'/{locale}/case/{slug}' not in drafts]
    extra = []
    if encoded:
        extra = ENCODED_WITHDRAWN_PATHS + [path.replace('/zh/case/', '/zh/%63ase/', 1)
                                           for path in drafts if path.startswith('/zh/case/')][:1]
    guides = normalize_guides([] if guides is None else guides)
    if guide_state not in ('open', 'either'):
        raise ValueError('Unknown guide publication state')
    retired = [path for path in retired if path not in guides]
    retired += [path for path in sorted(set(ALL_APPROVED_GUIDES + (withdrawn_guides or []))) if path not in guides and path not in retired]
    procurement = [] if procurement is None else procurement
    approval = BILINGUAL_SCOPE_SHA256 if ENGLISH_EQUIPMENT_PATH in procurement else None
    if ENGLISH_PARTS_PATH in procurement:
        approval = PARTS_SCOPE_SHA256
    procurement = normalize_procurement(procurement, approval)
    if procurement_state not in ('open', 'either'):
        raise ValueError('Unknown separate procurement publication state')
    retired += [p for p in APPROVED_PROCUREMENT_PATHS if p not in procurement and p not in retired]
    retired += [p.replace('/zh/', '/en/', 1) for p in APPROVED_PROCUREMENT_PATHS
                if p.replace('/zh/', '/en/', 1) not in procurement]
    redirects = {}
    for locale in ('zh', 'en'):
        old = f'/{locale}/case/henan-annealing-solution-line'
        new = f'/{locale}/case/stainless-strip-annealing-supply-scope'
        if new in group and ((state == 'open' and old in drafts) or
                             (state == 'either' and old in group)):
            redirects[old] = new
    return {'state': state, 'group': group, 'caseRedirects': redirects,
            'retired': retired + [path for path in drafts if path not in redirects] + extra,
            'guides': {'state': guide_state, 'paths': guides},
            'procurement': {'state': procurement_state, 'paths': procurement}}


def case_group_failure(statuses, contract):
    """Return the first case path that breaks the contract, or None."""
    allowed = {'open': {200}, 'closed': {404}, 'either': {200, 404}}[contract['state']]
    for path in contract['group']:
        if contract['state'] == 'either' and path in contract.get('caseRedirects', {}) and statuses.get(path) == 308:
            continue  # public_probe separately verifies its exact location and direct destination.
        if statuses.get(path) not in allowed:
            return path
    # A case page is never public while its locale's hub is withdrawn.
    for path in contract['group']:
        hub = '/'.join(path.split('/')[:3])
        if path != hub and statuses.get(path) == 200 and statuses.get(hub) != 200:
            return path
    return None


def sitemap_passes(urls, located, statuses, contract):
    """urls: every <loc> and alternate href; located: <loc> values only."""
    paths = {urlparse(url).path for url in located}
    if not {'/zh/news', '/en/news'} <= paths:
        return False
    procurement = contract.get('procurement', {'state': 'open', 'paths': []})
    approved_paths = contract.get('guides', {}).get('paths', []) + procurement['paths']
    for url in urls:
        parsed = urlparse(url)
        if parsed.path in APPROVED_PROCUREMENT_PATHS or parsed.path in [p.replace('/zh/', '/en/', 1) for p in APPROVED_PROCUREMENT_PATHS]:
            if parsed.query or parsed.fragment or parsed.path not in procurement['paths'] or statuses.get(parsed.path) != 200:
                return False
        if re.search(r'/(articles|solutions)(/|$)', parsed.path):
            if parsed.query or parsed.path not in approved_paths or statuses.get(parsed.path) != 200:
                return False
        if re.search(r'/case(/|$)', parsed.path):
            if parsed.query or parsed.path not in contract['group'] or statuses.get(parsed.path) != 200:
                return False
    guides = contract.get('guides', {'state': 'open', 'paths': []})
    if any(statuses.get(path) == 200 and path not in paths for path in guides['paths'] + procurement['paths']):
        return False
    return contract['state'] != 'open' or all(path in paths for path in contract['group'])


def sitemap_urls(xml):
    """Page addresses and their language alternates, as check-frontend.cjs reads them.
    Image and other extension entries are not pages."""
    root = ET.fromstring(xml)
    located = [loc.text or '' for url in root.iter(SITEMAP_NS + 'url') for loc in url.findall(SITEMAP_NS + 'loc')]
    alternates = [link.get('href', '') for link in root.iter(XHTML_NS + 'link')]
    return located, alternates


def probe(container, script, contract):
    raw = run(['docker', 'exec', '-e', 'RELEASE_CASE_CONTRACT=' + json.dumps(contract),
               container, 'node', '-e', script], timeout=300)
    report = json.loads(raw)
    if report.get('passed') is not True or report.get('sitemapPassed') is not True:
        raise RuntimeError('Candidate violates the public route or sitemap contract')
    if report.get('caseState') != contract['state']:
        raise RuntimeError('Candidate was checked against a different case contract')
    return report


def wait_healthy(container):
    for _ in range(60):
        row = json.loads(run(['docker', 'inspect', container]))[0]
        if row['State'].get('Health', {}).get('Status') == 'healthy':
            return
        if not row['State']['Running']:
            raise RuntimeError('Candidate exited before becoming healthy')
        time.sleep(2)
    raise RuntimeError('Candidate health check timed out')


def admin_assets(fetch, require_filter=True):
    """Read public static assets only; never log in or submit an inquiry action."""
    html = fetch('/')
    paths = sorted(set(re.findall(r'(?:src|href)=[\"\'](/assets/[A-Za-z0-9_.-]+\.(?:js|css))[\"\']', html)))
    if not paths or not any(path.endswith('.js') for path in paths):
        raise RuntimeError('Admin entry has no valid application assets')
    assets = {path: fetch(path) for path in paths}
    # Vite loads the inquiry page lazily; follow its entry-bundle reference.
    for name in sorted(set(re.findall(r'CustomRequirementPage-[A-Za-z0-9_-]+\.js', '\n'.join(assets.values())))):
        path = '/assets/' + name
        assets[path] = fetch(path)
    if any(not body.strip() or body.lstrip().lower().startswith('<!doctype') for body in assets.values()):
        raise RuntimeError('Admin static asset is missing or returned the HTML fallback')
    javascript = '\n'.join(body for path, body in assets.items() if path.endswith('.js'))
    if require_filter and not ('只看通知未送达' in javascript and 'undelivered' in javascript):
        raise RuntimeError('Admin inquiry filter is absent from the application bundle')
    if fetch('/inquiry-contract-version.txt').strip() != '2':
        raise RuntimeError('Admin inquiry contract is incompatible')
    return {'passed': True, 'filterBundleVerified': require_filter,
            'assets': {path: hashlib.sha256(body.encode()).hexdigest() for path, body in assets.items()},
            'authenticatedInteractionVerified': False, 'notificationsSent': False}


def admin_probe(container=None, require_filter=True):
    def fetch(path):
        if container:
            return run(['docker', 'exec', container, 'wget', '-qO-', 'http://127.0.0.1' + path])
        return run(['curl', '--fail', '--max-time', '25', '--silent', '--show-error',
                    'https://admin.jssngyl.cn' + path])
    return admin_assets(fetch, require_filter)


def admin_cache_probe(container=None):
    """Check entry headers and a definitely absent bundle without authentication."""
    checks = []
    for path in ['/', '/index.html', '/login', '/custom-requirements',
                 '/assets/__suneng_cache_probe_missing__.js']:
        # BusyBox wget stops before printing headers on a 404. The admin image
        # already includes curl, which preserves error-response headers.
        request = ['curl', '--silent', '--show-error', '--max-time', '20',
                   '-D', '-', '-o', '/dev/null']
        command = (['docker', 'exec', container, *request, 'http://127.0.0.1' + path]
                   if container else [*request, 'https://admin.jssngyl.cn' + path])
        response = subprocess.run(command, text=True, capture_output=True, timeout=25)
        headers = response.stdout + response.stderr
        status = re.search(r'HTTP/\S+\s+(\d{3})', headers)
        cache = ', '.join(re.findall(r'^\s*cache-control:\s*(.+)', headers, re.I | re.M)).strip()
        robots = re.search(r'^\s*x-robots-tag:\s*noindex, nofollow\s*$', headers, re.I | re.M)
        expected = 404 if path.endswith('.js') else 200
        if response.returncode != 0 or not status or int(status[1]) != expected or not robots:
            raise RuntimeError('Admin cache response failed: ' + path)
        if (expected == 200 and 'no-store' not in cache.lower()) or (
                expected == 404 and 'immutable' in cache.lower()):
            raise RuntimeError('Admin cache policy failed: ' + path)
        checks.append({'path': path, 'status': expected, 'cacheControl': cache})
    return checks


def public_probe(base_url, contract):
    def status_of(path):
        return run(['curl', '--max-time', '25', '--silent', '--show-error', '--output',
                    '/dev/null', '--write-out', '%{http_code}', base_url + path])
    results, statuses = [], {}
    for path, expected in [*[(p, 200) for p in PUBLIC_LIVE], *[(p, 404) for p in contract['retired']]]:
        status = status_of(path)
        if path == '/en/contact' and status in {'307', '308'}:
            # Do not follow arbitrary redirects. Verify the exact same-origin
            # section, then require its destination to serve a direct 200.
            response = run(['curl', '--max-time', '25', '--silent', '--show-error', '--output',
                            '/dev/null', '--write-out', '%{http_code}\n%{redirect_url}', base_url + path])
            observed = response.split('\n')
            target = '/en/about#contact'
            if observed != [status, base_url + target] or status_of('/en/about') != '200':
                raise RuntimeError('Public contact redirect check failed: ' + path)
            results.append({'path': path, 'status': int(status), 'redirectTo': target, 'targetStatus': 200})
            continue
        if status != str(expected):
            raise RuntimeError('Public route check failed: ' + path)
        results.append({'path': path, 'status': expected})
    for path in contract['group']:
        status = status_of(path)
        statuses[path] = int(status) if status.isdigit() else 0
    for old, new in contract.get('caseRedirects', {}).items():
        if contract['state'] == 'either' and statuses[new] == 404 and statuses[old] in (200, 404):
            continue  # The prior image can still serve the original case.
        observed = run(['curl', '--max-time', '25', '--silent', '--show-error', '--output',
                        '/dev/null', '--write-out', '%{http_code}\n%{redirect_url}', base_url + old]).splitlines()
        if observed != ['308', base_url + new] or statuses[new] != 200:
            raise RuntimeError('Public case redirect check failed: ' + old)
        results.append({'path': old, 'status': 308, 'redirectTo': new, 'targetStatus': statuses[new]})
    failed = case_group_failure(statuses, contract)
    if failed:
        raise RuntimeError('Public case route check failed: ' + failed)
    results += [{'path': path, 'status': status} for path, status in statuses.items()]
    guides = contract.get('guides', {'state': 'open', 'paths': []})
    for path in guides['paths']:
        status = int(status_of(path))
        if status not in ({200} if guides['state'] == 'open' else {200, 404}):
            raise RuntimeError('Public guide route check failed: ' + path)
        statuses[path] = status
        results.append({'path': path, 'status': status})
    procurement = contract.get('procurement', {'state': 'open', 'paths': []})
    for path in procurement['paths']:
        status = int(status_of(path))
        if status not in ({200} if procurement['state'] == 'open' else {200, 404}):
            raise RuntimeError('Public separately approved procurement route check failed: ' + path)
        statuses[path] = status
        results.append({'path': path, 'status': status})
    xml = run(['curl', '--fail', '--max-time', '25', '--silent', '--show-error', base_url + '/sitemap.xml'])
    located, alternates = sitemap_urls(xml)
    if not sitemap_passes(located + alternates, located, statuses, contract):
        raise RuntimeError('Public sitemap does not match the case publication contract')
    return results


class Release:
    def __init__(self, live, audit, manifest, health_script):
        self.live, self.audit = live, audit
        self.manifest = validate_manifest(manifest)
        self.admin_only = manifest.get('adminOnly', False)
        self.backend_only = manifest.get('backendOnly', False)
        self.preserve_frontend = self.admin_only or self.backend_only
        self.image_cache_bindings = frontend_image_cache.release_bindings(live, preserve_frontend=self.preserve_frontend)
        self.script = health_script
        self.receipt_path = live / 'RELEASE_ARTIFACTS.json'
        self.pins_path = live / 'verified-images.override.yml'
        self.pending_path = live / 'DEPLOYMENT_IN_PROGRESS.json'
        self.receipt = json.loads(self.receipt_path.read_text())
        self.active_components = active_components(self.receipt)
        if retired_admin(self.receipt) and ('admin' in manifest or self.admin_only):
            raise ValueError('The owner-retired admin UI cannot be released')
        self.production_services = ['postgres', 'nginx', *self.active_components]
        # Case pages served by the image being released, and by the live image
        # (older receipts predate case approval and serve none).
        self.served_guides = normalize_guides(manifest.get('approvedGuides', []))
        previous_guides = normalize_guides(self.receipt.get('frontendRelease', {}).get('servedGuides', []))
        self.previous_guides = previous_guides
        previous_release = self.receipt.get('frontendRelease') or {}
        self.has_procurement_scope = SCOPE_FIELD in manifest or SCOPE_FIELD in previous_release
        if previous_release.get(SCOPE_FIELD + 'Unverified'):
            raise ValueError('Previous procurement scope requires reconciliation')
        self.served_procurement = normalize_procurement(manifest.get(SCOPE_FIELD, []), manifest.get('procurementApprovalSha256'), require_approval=True)
        self.previous_procurement = normalize_procurement(previous_release.get(SCOPE_FIELD, []), previous_release.get('procurementApprovalSha256'))
        self.served_procurement_approval = resolve_approval_sha(manifest.get('procurementApprovalSha256'))
        self.previous_procurement_approval = resolve_approval_sha(previous_release.get('procurementApprovalSha256'))
        target_cases = normalize_cases(manifest.get('approvedCases', APPROVED_CASES))
        self.served_cases = target_cases if manifest.get('caseState', 'open') == 'open' else NO_CASES
        self.live_cases = normalize_cases((self.receipt.get('frontendRelease') or {}).get('servedCases', NO_CASES))
        self.target_contract = case_contract(manifest.get('caseState', 'open'), target_cases,
                                             encoded=not manifest.get('legacyEncodedPaths', False), guides=self.served_guides, withdrawn_guides=previous_guides,
                                             withdrawn=self.live_cases, procurement=self.served_procurement)
        self.lenient_contract = case_contract('either', merge_cases(target_cases, self.live_cases), encoded=False, guides=sorted(set(previous_guides + self.served_guides)), guide_state='either', procurement=sorted(set(self.previous_procurement + self.served_procurement)), procurement_state='either')
        self.original_marker = (live / 'DEPLOY_COMMIT').read_bytes() if (live / 'DEPLOY_COMMIT').exists() else None
        self.env = {**os.environ}
        if manifest.get('sourceCommit'):
            self.env['DEPLOY_COMMIT'] = manifest['sourceCommit']
        self.override = audit / 'target.override.json'
        self.target = copy.deepcopy(self.receipt['images'])
        self.target['frontend'] = manifest['image']
        self.migration_backup_verified = False
        self.components = [] if self.preserve_frontend else ['frontend']
        self.protected = [s for s in PROTECTED if s != 'admin' or 'admin' in self.active_components]
        if self.preserve_frontend:
            self.protected.append('frontend')
            # The unchanged frontend keeps its own publication contract and identity.
            self.served_cases = self.live_cases
            self.served_guides = self.previous_guides
            self.served_procurement = self.previous_procurement
            self.served_procurement_approval = self.previous_procurement_approval
            self.target_contract = case_contract('open' if any(self.live_cases.values()) else 'closed',
                                                 self.live_cases, guides=self.previous_guides, procurement=self.previous_procurement)
            self.lenient_contract = self.target_contract
        if 'backend' in manifest:
            self.target['backend'] = manifest['backend']['image']
            self.components = ['backend'] if self.backend_only else ['backend', 'frontend']
            self.protected.remove('backend')
        if 'admin' in manifest:
            self.target['admin'] = manifest['admin']['image']
            self.components.append('admin')
            self.protected.remove('admin')

    def compose(self, override=None):
        return ['docker', 'compose', '-p', 'website', '--project-directory', str(self.live),
                '--env-file', str(self.live / '.env.production'), '-f',
                str(self.live / 'docker-compose.prod.yml'), '-f', str(override or self.override)]

    def write_override(self, path, images):
        doc = {'services': {name: {'image': image, 'pull_policy': 'never'}
                            for name, image in images.items()}}
        cache = self.image_cache_bindings.get(images.get('frontend'))
        if cache:
            frontend_image_cache.attach(doc, cache)
        atomic_json(path, doc)

    def replace_frontend(self, override=None):
        # The historical method name is kept for frontend-only callers and tests.
        recovery_envs = {}
        if override is not None:
            # Verify every selected old image/source before switching any service.
            # Components may have been released from different source commits.
            try:
                material = json.loads(Path(override).read_text())
                for service in self.components:
                    old_image = self.receipt['images'][service]
                    if material['services'][service]['image'] != old_image:
                        raise ValueError('Recovery override does not select the recorded old ' + service)
                    previous = self.receipt.get(service + 'Release') or {}
                    if not isinstance(previous, dict):
                        raise ValueError('Previous source record is invalid')
                    legacy_frontend = self.components == ['frontend']
                    if ('image' in previous or not legacy_frontend) and previous.get('image') != old_image:
                        raise ValueError('Previous ' + service + ' source record names another image')
                    old_source = previous.get('sourceCommit')
                    known_source = (isinstance(old_source, str) and SHA.fullmatch(old_source)
                                    and previous.get('sourceIdentity', 'git-commit') == 'git-commit')
                    if not known_source and not legacy_frontend:
                        raise ValueError('Previous ' + service + ' source commit cannot be verified')
                    recovery_envs[service] = {**self.env, 'DEPLOY_COMMIT': old_source if known_source else 'unknown'}
            except (OSError, ValueError, TypeError, KeyError) as error:
                raise RuntimeError('Recovery image or provenance cannot be verified') from error
        for service in self.components:
            compose_env = recovery_envs.get(service, self.env)
            if service == 'frontend':
                retained = getattr(self, 'frontend_handoff', None)
                if override is not None and retained is not None and (retained.created or retained.restored):
                    # Reuse the already-running bridge. Starting another copy
                    # here could reject recovery after memory drops slightly.
                    retained.restore()
                    continue
                from frontend_handoff import replace
                contract = self.lenient_contract if override is not None else self.target_contract
                try:
                    self.frontend_handoff = replace(self.live, self.audit, self.compose(override), compose_env, run, wait_healthy,
                            lambda container, previous: probe(container, self.script,
                                self.lenient_contract if previous else contract),
                            target_image=self.receipt['images']['frontend'] if override is not None else self.target['frontend'],
                            retain=True)
                except Exception as error:
                    self.frontend_handoff = getattr(error, 'frontend_handoff', None)
                    raise
            else:
                run(self.compose(override) + ['up', '-d', '--no-deps', '--no-build', '--pull', 'never', service], env=compose_env)
                wait_healthy('corp-site-' + service)
        run(['docker', 'exec', 'corp-site-nginx', 'nginx', '-t'])
        run(['docker', 'exec', 'corp-site-nginx', 'nginx', '-s', 'reload'])

    FRONTEND_CONTINUITY_VERSION = 2

    def finish_frontend_handoff(self):
        retained = getattr(self, 'frontend_handoff', None)
        if retained is not None and retained.created:
            retained.finish()

    def backend_check(self, migrate=False, running=False, recovery=False):
        dates = self.manifest.get('backendMigration') == NEWS_DATES and not (running or recovery)
        readonly = (self.backend_only and not dates) or recovery
        if dates and migrate and not self.migration_backup_verified:
            raise RuntimeError('Verified backup required for news dates')
        if readonly and migrate:
            raise RuntimeError('Backend-only releases cannot apply migrations')
        script = Path(__file__).with_name('check-backend.cjs').read_text()
        if running:
            container = 'corp-site-backend'
            strict = []
            if readonly:
                container, image = run(['docker', 'inspect', '--format', '{{.Id}} {{.Image}}', container]).split()
                if not DIGEST.fullmatch(container) or not IMAGE.fullmatch(image):
                    raise RuntimeError('Could not identify running backend')
                strict = ['-e', 'RELEASE_NO_MIGRATIONS=1', '-e', 'RELEASE_APPLY_INDEX=0',
                          '-e', 'RELEASE_VERIFIED_BACKEND_IMAGE=' + image]
            command = ['docker', 'exec', *strict, container, 'node', '-e', script]
        else:
            # Run only a bounded read/check command. Never start the inquiry notification worker twice.
            command = self.compose() + ['run', '--rm', '--no-deps', '--pull', 'never',
                       '-e', 'RELEASE_NEWS_DATES=' + ('1' if dates else '0'),
                       '-e', 'RELEASE_APPLY_INDEX=' + ('1' if migrate else '0'),
                       '-e', 'RELEASE_NO_MIGRATIONS=' + ('1' if readonly else '0'),
                       '-e', 'RELEASE_BACKUP_VERIFIED=' + ('1' if migrate and self.migration_backup_verified else '0'),
                       '-e', 'RELEASE_VERIFIED_BACKEND_IMAGE=' + self.target['backend'],
                       '--entrypoint', 'node', 'backend', '-e', script]
        report = json.loads(run(command, env=self.env, timeout=180))
        if dates and (report.get('pendingMigrationCount') != 2 or
                      report.get('newsDates') != ('verified' if migrate else 'pending')):
            raise RuntimeError('Unverified news migration pair')
        if readonly and report.get('pendingMigrationCount') != 0:
            raise RuntimeError('Backend-only releases require zero pending migrations')
        if report.get('passed') is not True or ((migrate or running or readonly) and report.get('aggregateAvailable') is not True):
            raise RuntimeError('Backend aggregate or migration verification failed')
        return report

    def verify_backup(self):
        from backup_gate import verify_daily_backup
        return verify_daily_backup()

    def admin_check(self, require_cache=False):
        canary = 'suneng-admin-check-' + uuid.uuid4().hex[:12]
        try:
            run(self.compose() + ['run', '-d', '--no-deps', '--pull', 'never',
                                 '--name', canary, 'admin'], env=self.env)
            wait_healthy(canary)
            result = admin_probe(canary)
            if require_cache:
                result['cacheChecks'] = admin_cache_probe(canary)
            return result
        finally:
            subprocess.run(['docker', 'rm', '-f', canary], capture_output=True, timeout=30)

    def acquisition_check(self, container, phase):
        report = acquisition_continuity_probe(container, public=phase == 'public')
        atomic_json(self.audit / (phase + '-acquisition.json'), report)
        if report['passed'] is not True:
            raise RuntimeError('Approved procurement continuity failed: ' + phase)
        return report

    def procurement_check(self, container, phase, paths, approval_sha):
        report = approved_procurement_probe(container, paths, public=phase.startswith('public'), approval_sha=approval_sha)
        atomic_json(self.audit / (phase + '-approved-procurement.json'), report)
        if report['passed'] is not True:
            raise RuntimeError('Separate approved procurement continuity failed: ' + phase)
        return report

    def frontend_receipt(self):
        return {**self.manifest, 'servedCases': self.served_cases,
                **({'servedGuides': self.served_guides} if self.served_guides else {}),
                **({SCOPE_FIELD: self.served_procurement,
                    'procurementApprovalSha256': self.served_procurement_approval} if self.has_procurement_scope else {})}

    def check_phase_protection(self, stage, receipt=None, pending=None):
        # Optional shared-host guard; historical direct callers retain their strict signatures.
        guard = getattr(self, 'phase_guard', None)
        if guard is not None:
            guard.check(stage, receipt, pending)

    def execute(self, apply=False, kind='deploy'):
        dates = self.manifest.get('backendMigration') == NEWS_DATES
        if dates and kind != 'deploy':
            raise RuntimeError('Rollback never migrates news dates')
        if self.manifest.get('legacyEncodedPaths') and kind != 'rollback':
            raise RuntimeError('Encoded-path probes may be skipped only for an owner-approved rollback')
        if self.pending_path.exists() or self.pending_path.is_symlink():
            raise RuntimeError('An interrupted deployment requires reconciliation before another attempt')
        if (self.live / '.DO_NOT_DEPLOY').exists() or (self.live / '.DO_NOT_DEPLOY').is_symlink():
            raise RuntimeError('This checkout is explicitly blocked from deployment')
        storage = working_space(self.live, kind)
        before = inspect(self.production_services)
        assert_current(self.receipt, before, self.manifest['expectedCurrentImage'])
        protected = signature([r for r in before if r['Name'].removeprefix('/corp-site-') in self.protected])
        if 'backend' in self.manifest and self.receipt['images']['backend'] != self.manifest['backend']['expectedCurrentImage']:
            raise RuntimeError('Backend changed since this release was prepared')
        image = json.loads(run(['docker', 'image', 'inspect', self.manifest['image']]))[0]
        if image['Id'] != self.manifest['image']:
            raise RuntimeError('Target did not resolve to the exact imported image')
        if self.manifest.get('sourceIdentity') == 'git-commit':
            source = (self.receipt.get('frontendRelease', {}).get('sourceCommit')
                      if self.preserve_frontend else self.manifest['sourceCommit'])
            if not source or (image.get('Config', {}).get('Labels') or {}).get('org.opencontainers.image.revision') != source:
                raise RuntimeError('Image was not built from the recorded source commit')
        self.write_override(self.override, self.target)
        backend_preflight = None
        if 'backend' in self.manifest:
            backend_image = json.loads(run(['docker', 'image', 'inspect', self.target['backend']]))[0]
            if backend_image['Id'] != self.target['backend'] or (backend_image.get('Config', {}).get('Labels') or {}).get('org.opencontainers.image.revision') != self.manifest['sourceCommit']:
                raise RuntimeError('Backend image was not built from the same reviewed source')
            backend_preflight = self.backend_check()
            if self.backend_only and not dates and (backend_preflight.get('pendingMigrationCount') != 0 or
                                      backend_preflight.get('aggregateAvailable') is not True):
                raise RuntimeError('Backend-only releases require a verified unchanged schema')
        admin_candidate = None
        if 'admin' in self.manifest:
            if self.receipt['images']['admin'] != self.manifest['admin']['expectedCurrentImage']:
                raise RuntimeError('Admin changed since this release was prepared')
            admin_image = json.loads(run(['docker', 'image', 'inspect', self.target['admin']]))[0]
            if admin_image['Id'] != self.target['admin'] or (admin_image.get('Config', {}).get('Labels') or {}).get('org.opencontainers.image.revision') != self.manifest['sourceCommit']:
                raise RuntimeError('Admin image was not built from the same reviewed source')
            admin_candidate = self.admin_check(require_cache=self.admin_only and kind != 'rollback')
        same = all(self.target[name] == self.receipt['images'][name] for name in self.components)
        if same and not self.preserve_frontend:
            front = self.target['frontend']
            if front in self.image_cache_bindings:
                actual = json.loads(run(['docker', 'inspect', 'corp-site-frontend']))[0]
                frontend_image_cache.check_same_image_binding(self.image_cache_bindings[front], actual.get('Mounts', []))
        check_html = self.manifest.get('htmlCachePolicy') == 'no-store' and not self.preserve_frontend
        check_acquisition = (kind == 'deploy' and not self.preserve_frontend
                             and self.target['frontend'] != self.receipt['images']['frontend'])
        candidate_acquisition = None
        candidate_procurement = None
        candidate_html = None
        canary = 'suneng-release-check-' + uuid.uuid4().hex[:12]
        if same or self.preserve_frontend:
            internal = probe('corp-site-frontend', self.script, self.target_contract)
            if self.served_procurement:
                candidate_procurement = self.procurement_check('corp-site-frontend', 'candidate', self.served_procurement, self.served_procurement_approval)
            if check_html:
                candidate_html = frontend_html_probe('corp-site-frontend', require_no_store=kind != 'rollback')
        else:
            try:
                run(self.compose() + ['run', '-d', '--no-deps', '--pull', 'never',
                                     '--name', canary, 'frontend'], env=self.env)
                wait_healthy(canary)
                internal = probe(canary, self.script, self.target_contract)
                if self.served_procurement:
                    candidate_procurement = self.procurement_check(canary, 'candidate', self.served_procurement, self.served_procurement_approval)
                if check_html:
                    candidate_html = frontend_html_probe(canary, require_no_store=kind != 'rollback')
                if check_acquisition:
                    candidate_acquisition = self.acquisition_check(canary, 'candidate')
            finally:
                # This uniquely named canary is the only container cleanup permitted here.
                subprocess.run(['docker', 'rm', '-f', canary], capture_output=True, timeout=30)
        if signature(inspect(self.protected)) != protected:
            raise RuntimeError('A protected production service changed during preflight')
        result = {'at': now(), 'passed': True, 'applied': False, 'kind': kind,
                  'image': self.target['frontend'], 'internalChecks': internal,
                  'storageCheck': storage,
                  'dataRestored': False, 'notificationsSent': False, 'components': self.components}
        if admin_candidate:
            result['adminCandidate'] = admin_candidate
        if backend_preflight is not None:
            result['backendPreflight'] = backend_preflight
        if candidate_html is not None:
            result['candidateHtml'] = candidate_html
        if candidate_acquisition is not None:
            result['candidateAcquisition'] = candidate_acquisition
        if candidate_procurement is not None:
            result['candidateApprovedProcurement'] = candidate_procurement
        if not apply or same:
            # Without a switch the public site still runs the current image.
            result['publicChecks'] = public_probe('https://www.jssngyl.cn', self.target_contract if same else self.lenient_contract)
            public_scope = self.served_procurement if same or self.preserve_frontend else self.previous_procurement
            public_approval = self.served_procurement_approval if same or self.preserve_frontend else self.previous_procurement_approval
            if public_scope:
                result['publicApprovedProcurement'] = self.procurement_check('corp-site-frontend', 'public', public_scope, public_approval)
            if check_html and same:
                result['publicHtml'] = frontend_html_probe(expected=candidate_html, require_no_store=kind != 'rollback')
            self.check_phase_protection('preflight')
            atomic_json(self.audit / 'preflight.json', result)
            return result
        if backend_preflight and backend_preflight.get('pendingMigrationCount', 0):
            result['databaseBackup'] = self.verify_backup()
            if result['databaseBackup'].get('verified') is not True:
                raise RuntimeError('Database backup was not verified')
            self.migration_backup_verified = True
        # Re-check the expected current version immediately before replacement.
        result['storageCheck'] = working_space(self.live, kind)
        current = inspect(self.production_services)
        assert_current(self.receipt, current, self.manifest['expectedCurrentImage'])
        if signature([row for row in current if row['Name'].removeprefix('/corp-site-') in self.protected]) != protected:
            raise RuntimeError('A protected production service changed before replacement')
        self.check_phase_protection('before-switch')
        atomic_json(self.audit / 'previous-receipt.json', self.receipt)
        self.write_override(self.audit / 'previous.override.json', self.receipt['images'])
        pending = {'at': now(), 'auditDirectory': str(self.audit),
                   'previousImages': self.receipt['images'], 'targetImages': self.target,
                   'previousServedCases': self.live_cases, 'targetServedCases': self.served_cases,
                   'previousServedGuides': self.previous_guides, 'targetServedGuides': self.served_guides,
                   'previousApprovedProcurementPages': self.previous_procurement, 'targetApprovedProcurementPages': self.served_procurement,
                   'previousProcurementApprovalSha256': self.previous_procurement_approval,
                   'targetProcurementApprovalSha256': self.served_procurement_approval}
        atomic_json(self.pending_path, pending)
        try:
            self.check_phase_protection('switch-start', pending=pending)
            if dates:
                result['backendMigration'] = self.backend_check(migrate=True)
                # The original process must still read the extended schema before traffic moves.
                result['backendBeforeSwitch'] = self.backend_check(running=True)
            elif self.backend_only:
                # Ordinary backend-only deployments remain strictly read-only.
                result['backendBeforeSwitch'] = self.backend_check()
            elif 'backend' in self.manifest:
                result['backendMigration'] = self.backend_check(migrate=True)
            self.replace_frontend()
            if 'backend' in self.manifest:
                result['backendVerification'] = self.backend_check(running=True)
            result['internalChecks'] = probe('corp-site-frontend', self.script, self.target_contract)
            result['publicChecks'] = public_probe('https://www.jssngyl.cn', self.target_contract)
            if self.served_procurement:
                result['publicApprovedProcurement'] = self.procurement_check('corp-site-frontend', 'public', self.served_procurement, self.served_procurement_approval)
            if check_acquisition:
                result['publicAcquisition'] = self.acquisition_check('corp-site-frontend', 'public')
            if check_html:
                result['publicHtml'] = frontend_html_probe(expected=candidate_html, require_no_store=kind != 'rollback')
            if 'admin' in self.manifest:
                result['adminPublic'] = admin_probe()
                if self.admin_only and kind != 'rollback':
                    result['adminPublic']['cacheChecks'] = admin_cache_probe()
                if result['adminPublic']['assets'] != admin_candidate['assets']:
                    raise RuntimeError('Public admin assets do not match the checked candidate')
            if signature(inspect(self.protected)) != protected:
                raise RuntimeError('A protected production service changed')
            if any(row['Image'] != self.target[row['Name'].removeprefix('/corp-site-')] for row in inspect(self.components)):
                raise RuntimeError('Running frontend identity does not match target')
            self.check_phase_protection('after-switch')
            receipt = copy.deepcopy(self.receipt)
            receipt.update({'images': self.target, 'sourceIdentity': 'component-release',
                            **({} if self.preserve_frontend else {'frontendRelease': self.frontend_receipt()}),
                            'previousReceipt': str(self.audit / 'previous-receipt.json'),
                            'productionVerifiedAt': now(), 'deploymentStatus': 'verified',
                            'releaseOperation': kind, 'releaseOperationReceipt': str(self.audit / 'result.json')})
            if 'backend' in self.manifest:
                receipt['backendRelease'] = {**self.manifest['backend'], 'sourceCommit': self.manifest['sourceCommit'],
                                             'sourceIdentity': 'git-commit'}
            if 'admin' in self.manifest:
                receipt['adminRelease'] = {**self.manifest['admin'], 'sourceCommit': self.manifest['sourceCommit'],
                                           'sourceIdentity': 'git-commit', 'publicAssets': result['adminPublic']['assets']}
            self.write_override(self.pins_path, self.target)
            atomic_json(self.receipt_path, receipt)
            # Version marker refers to the checked-in source of a newly built image only.
            if self.manifest.get('sourceCommit') and not self.preserve_frontend:
                marker = self.live / 'DEPLOY_COMMIT.next'
                marker.write_text(self.manifest['sourceCommit'] + '\n')
                marker.replace(self.live / 'DEPLOY_COMMIT')
            self.check_phase_protection('after-commit', receipt)
            self.finish_frontend_handoff()
            self.pending_path.unlink()
            result['applied'] = True
        except Exception as error:
            result.update({'passed': False, 'failureType': type(error).__name__})
            try:
                self.check_phase_protection('before-recovery')
                # A failed handoff already preserves/restores the previous
                # frontend. Recreating it again can turn a safe capacity or
                # readiness refusal into an unnecessary second switch.
                if self.components != ['frontend'] or not getattr(error, 'frontend_preserved', False):
                    self.replace_frontend(self.audit / 'previous.override.json')
                if any(row['Image'] != self.receipt['images'][row['Name'].removeprefix('/corp-site-')] for row in inspect(self.components)):
                    raise RuntimeError('Recovery did not restore the previous image')
                if self.backend_only:
                    result['backendRecoveryVerification'] = self.backend_check(running=True)
                elif 'backend' in self.manifest:
                    result['backendRecoveryVerification'] = self.backend_check(running=True, recovery=True)
                # The restored image may predate the approved cases.
                probe('corp-site-frontend', self.script, self.lenient_contract)
                public_probe('https://www.jssngyl.cn', self.lenient_contract)
                if self.previous_procurement:
                    result['previousApprovedProcurement'] = self.procurement_check('corp-site-frontend', 'public-recovery', self.previous_procurement, self.previous_procurement_approval)
                if 'admin' in self.manifest:
                    if admin_probe('corp-site-admin', require_filter=False)['assets'] != admin_probe(require_filter=False)['assets']:
                        raise RuntimeError('Public admin assets did not return to the previous image')
                if signature(inspect(self.protected)) != protected:
                    raise RuntimeError('Protected services changed during recovery')
                self.write_override(self.pins_path, self.receipt['images'])
                atomic_json(self.receipt_path, self.receipt)
                if self.original_marker is not None:
                    marker = self.live / 'DEPLOY_COMMIT.recovering'
                    marker.write_bytes(self.original_marker)
                    marker.replace(self.live / 'DEPLOY_COMMIT')
                elif (self.live / 'DEPLOY_COMMIT').exists():
                    (self.live / 'DEPLOY_COMMIT').unlink()
                self.check_phase_protection('after-recovery', self.receipt)
                self.finish_frontend_handoff()
                self.pending_path.unlink()
                result['previousFrontendRestoredAndVerified'] = True
                if self.backend_only:
                    result['previousBackendRestoredAndVerified'] = True
                if 'admin' in self.manifest:
                    result['previousAdminRestoredAndVerified'] = True
            except Exception:
                # Leave an explicit pending marker and accurate image identity, never a false success.
                retained = getattr(self, 'frontend_handoff', None)
                if retained is not None:
                    result['frontendHandoff'] = retained.observation()
                guard = getattr(self, 'phase_guard', None)
                if guard is not None and not guard.owns_pending():
                    # Unknown marker ownership also forbids overwriting another operation's metadata.
                    observed = {row['Name'].removeprefix('/corp-site-'): row['Image'] for row in inspect(self.active_components)}
                    result.update({'observedImages': observed, 'reconciliationRequired': True,
                                   'liveMetadataPreserved': True, 'previousFrontendRestoredAndVerified': False})
                    if self.backend_only:
                        result['previousBackendRestoredAndVerified'] = False
                    if 'admin' in self.manifest:
                        result['previousAdminRestoredAndVerified'] = False
                    atomic_json(self.audit / 'result.json', result)
                    raise RuntimeError('Release ownership changed; reconciliation required') from error
                if not self.pending_path.exists() and not self.pending_path.is_symlink():
                    from phase_runtime import exclusive_json
                    exclusive_json(self.pending_path, {**pending, 'reconciliationRequired': True})
                observed = {row['Name'].removeprefix('/corp-site-'): row['Image'] for row in inspect(self.active_components)}
                failed = copy.deepcopy(self.receipt)
                failed.update({'images': observed, 'deploymentStatus': 'recovery-required', 'releaseOperationReceipt': str(self.audit / 'result.json')})
                if 'frontendHandoff' in result:
                    failed['frontendHandoff'] = result['frontendHandoff']
                # Describe the cases of the frontend that is actually running.
                if observed.get('frontend') != self.receipt['images']['frontend']:
                    if observed.get('frontend') == self.target['frontend']:
                        failed['frontendRelease'] = self.frontend_receipt()
                    else:
                        failed['frontendRelease'] = {**(self.receipt.get('frontendRelease') or {}),
                                                     'servedCases': merge_cases(self.live_cases, self.served_cases),
                                                     'servedCasesUnverified': True,
                                                     **({SCOPE_FIELD: sorted(set(self.previous_procurement + self.served_procurement)),
                                                         SCOPE_FIELD + 'Unverified': True} if self.has_procurement_scope else {}),
                                                     **({'servedGuides': sorted(set(self.previous_guides + self.served_guides)),
                                                         'servedGuidesUnverified': True} if self.previous_guides or self.served_guides else {})}
                self.write_override(self.pins_path, observed)
                atomic_json(self.receipt_path, failed)
                result['previousFrontendRestoredAndVerified'] = False
                if self.backend_only:
                    failed['backendRelease'] = {'image': observed['backend'], 'verificationRequired': True}
                    atomic_json(self.receipt_path, failed)
                    result['previousBackendRestoredAndVerified'] = False
                if 'admin' in self.manifest:
                    failed['adminRelease'] = {'image': observed['admin'], 'verificationRequired': True}
                    atomic_json(self.receipt_path, failed)
                    result['previousAdminRestoredAndVerified'] = False
            atomic_json(self.audit / 'result.json', result)
            raise RuntimeError('Release failed; see the private operation receipt') from error
        atomic_json(self.audit / 'result.json', result)
        if kind == 'deploy' and self.manifest.get('sourceIdentity') == 'git-commit':
            # Browser acceptance happens after publication. Queue only; never
            # retire recovery images inside the publication/rollback transaction.
            try:
                from release_retention import queue
                result['retention'] = queue(self.live, self.audit, self.components, self.manifest['sourceCommit'])
            except Exception:
                result['retention'] = {'status': 'needs-attention', 'imagesRemoved': False}
            atomic_json(self.audit / 'result.json', result)
        return result


def publication_reservation(live, kind, apply, home=Path('/opt/shuju')):
    from contextlib import nullcontext
    from storage_reservations import reserve
    from storage_policy import DEPLOY_RESERVE, ROLLBACK_RESERVE
    if not apply or not home.is_dir() or live.stat().st_dev != Path('/').stat().st_dev:
        return nullcontext()
    # Images are already staged. This is the native switch/rollback working space.
    amount = DEPLOY_RESERVE if kind == 'deploy' else ROLLBACK_RESERVE
    return reserve(home / 'shared/other-system-reservations.json', amount)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest', type=Path)
    parser.add_argument('--live', type=Path, default=Path('/opt/website'))
    parser.add_argument('--audit-root', type=Path, default=Path('/data/migration-rehearsals/release-ops'))
    parser.add_argument('--apply', action='store_true', help='Replace only the explicitly selected frontend/backend/admin components')
    parser.add_argument('--kind', choices=['deploy', 'rollback'], default='deploy')
    parser.add_argument('--failure-webhook-file', type=Path,
                        help='Owner-only Feishu credential file; failure notices only on --apply')
    parser.add_argument('--capture-preparation-baseline', type=Path,
                        help='Capture new frozen preparation evidence under the deployment lock')
    parser.add_argument('--preparation-baseline', type=Path,
                        help='Verify shared-host preparation evidence; only healthy pre-phase restarts may refresh')
    parser.add_argument('--protect-file', type=Path, action='append', default=[],
                        help='Additional shared application configuration to protect during this batch')
    parser.add_argument('--phase-directory', type=Path,
                        help='Batch directory for append-only timing receipts and explicit preflight resume')
    parser.add_argument('--status', action='store_true', help='Read phase receipts without checking or changing production')
    parser.add_argument('--resume', action='store_true', help='Explicitly rerun a failed/interrupted preflight; never repeat apply')
    args = parser.parse_args(argv)
    if args.status:
        if not args.phase_directory or args.apply or args.resume or args.capture_preparation_baseline:
            parser.error('--status requires only a phase directory and cannot perform release actions')
        from phase_runtime import status
        print(json.dumps(status(args.phase_directory)))
        return
    if not args.manifest:
        parser.error('--manifest is required for capture and release actions')
    if args.capture_preparation_baseline and (args.apply or args.resume or args.preparation_baseline or args.phase_directory):
        parser.error('Capture is a separate, non-apply action')
    if args.protect_file and not args.capture_preparation_baseline:
        parser.error('--protect-file is recorded only when capturing a new baseline')
    if args.resume and (args.apply or not args.phase_directory):
        parser.error('--resume requires a phase directory and cannot repeat apply')
    if args.preparation_baseline and not args.phase_directory:
        parser.error('--preparation-baseline requires a phase directory to retain timing and interruption receipts')
    os.umask(0o077)
    manifest = validate_manifest(json.loads(args.manifest.read_text()))
    webhook = None
    if args.failure_webhook_file:
        from deployment_notice import read_webhook
        webhook = read_webhook(args.failure_webhook_file)
    with open('/var/lock/corp-site-deploy.lock', 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        with publication_reservation(args.live, args.kind, args.apply):
            if args.capture_preparation_baseline:
                from preparation_guard import capture
                print(json.dumps(capture(args.capture_preparation_baseline, args.live, manifest, run, args.protect_file)))
                return
            audit = args.audit_root / (datetime.datetime.now().strftime('%Y%m%d-%H%M%S-') + uuid.uuid4().hex[:8])
            audit.mkdir(parents=True)
            script = Path(__file__).with_name('check-frontend.cjs').read_text()
            release = Release(args.live, audit, manifest, script)
            if args.phase_directory:
                from phase_runtime import run_phase
                def action(attempt):
                    if args.preparation_baseline:
                        from preparation_guard import execute_prepared
                        return execute_with_notice(release, args.apply, args.kind, webhook,
                                                   lambda: execute_prepared(release, args.apply, args.kind, args.preparation_baseline, run))
                    return execute_with_notice(release, args.apply, args.kind, webhook)
                identity = {'manifest': manifest, 'kind': args.kind, 'live': str(args.live.resolve()),
                            'preparationBaselineSha256': hashlib.sha256(args.preparation_baseline.read_bytes()).hexdigest() if args.preparation_baseline else None}
                result = run_phase(args.phase_directory, 'apply' if args.apply else 'preflight', action,
                                   identity=identity, resume=args.resume)
            else:
                result = execute_with_notice(release, args.apply, args.kind, webhook)
            print(json.dumps(result))


def execute_with_notice(release, apply, kind, webhook=None, action=None):
    try:
        return action() if action is not None else release.execute(apply, kind)
    except Exception:
        if apply and webhook:
            from deployment_notice import send
            try:
                receipt = send(webhook, kind=kind)
            except Exception:
                receipt = {'platformAccepted': False, 'humanReceiptVerified': False}
                print('Deployment failed and its notification was not accepted.', file=sys.stderr)
            # A notification or receipt-writing failure must not hide release failure.
            try:
                atomic_json(release.audit / 'failure-notification.json', receipt)
            except OSError:
                print('Could not persist notification receipt.', file=sys.stderr)
        raise


if __name__ == '__main__':
    main()
