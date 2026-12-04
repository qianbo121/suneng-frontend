"""按不可变镜像选择独立图片缓存，恢复时以实际旧容器的挂载为准。"""
import json
import re
from pathlib import Path

CACHE_DIR = '/app/frontend/.next/cache/images'
ALIAS = 'suneng_frontend_image_cache'
VOLUME = re.compile(r'suneng-website-img-[a-z0-9][a-z0-9-]{0,42}')


def load_bindings(live):
    path = Path(live) / 'shared' / 'frontend-image-cache-bindings.json'
    if not path.exists():
        return {}
    doc = json.loads(path.read_text())
    bindings = doc.get('images')
    if doc.get('schemaVersion') != 1 or not isinstance(bindings, dict):
        raise ValueError('Invalid approved frontend cache bindings')
    if any(not re.fullmatch(r'sha256:[0-9a-f]{64}', key) or not isinstance(v, str) or not VOLUME.fullmatch(v) for key, v in bindings.items()):
        raise ValueError('Cache binding needs an immutable image and a project-owned volume')
    return bindings


def pinned_frontend(live):
    path = Path(live) / 'verified-images.override.yml'
    if not path.exists():
        return {}
    text = path.read_text()
    if ALIAS not in text:
        return {}
    doc = json.loads(text)
    frontend = doc['services']['frontend']
    if any(isinstance(v,dict) and v.get('source') == ALIAS and v.get('target') == CACHE_DIR for v in frontend.get('volumes', [])):
        return {frontend['image']: doc['volumes'][ALIAS]['name']}
    return {}


def release_bindings(live, *, preserve_frontend):
    current = pinned_frontend(live)
    if preserve_frontend:
        return current
    bindings = load_bindings(live)
    for image, volume in current.items():
        if bindings.get(image, volume) != volume:
            raise ValueError('The current image cache must remain available to roll back')
    return {**bindings, **current}


def attach(doc, volume):
    if not VOLUME.fullmatch(volume):
        raise ValueError('Unexpected previous frontend image cache volume')
    frontend = doc['services']['frontend']
    frontend.setdefault('volumes', []).append({'type':'volume','source':ALIAS,'target':CACHE_DIR,'volume':{'nocopy':True}})
    doc.setdefault('volumes', {})[ALIAS] = {'external':True,'name':volume}

def check_same_image_binding(expected, actual_mounts):
    mount = next((v for v in actual_mounts if v.get('Destination') == CACHE_DIR), None)
    if mount is not None and (mount.get('Type') != 'volume' or mount.get('RW') is not True):
        raise ValueError('Unexpected mount at the frontend image cache path')
    observed = mount.get('Name') if mount else None
    if observed != expected:
        raise ValueError('Use a distinct approved frontend image for a cache configuration change; preserve the running version for rollback')

def recovery_compose(compose, recovery_path, previous):
    minimal = {'services':{'frontend':{'image':previous['Image'],'pull_policy':'never'}}}
    target = None
    if len(compose) >= 2 and compose[-2] == '-f' and Path(compose[-1]).is_file():
        try:
            target = json.loads(Path(compose[-1]).read_text())
        except (ValueError, UnicodeDecodeError):
            pass
    previous_mount = next((v for v in previous.get('Mounts', []) if v.get('Destination') == CACHE_DIR), None)
    if not previous_mount and not (target and ALIAS in target.get('volumes', {})):
        recovery_path.write_text(json.dumps(minimal))
        return [*compose, '-f', str(recovery_path)]
    if not target or 'frontend' not in target.get('services', {}):
        raise ValueError('Cache-aware recovery requires the complete selected frontend override')
    # Replace the generated final override. Stacking a legacy override without mounts would
    # otherwise inherit the candidate cache even when the previous version had no mount.
    frontend = target['services']['frontend']
    frontend.update(minimal['services']['frontend'])
    retained = [v for v in frontend.get('volumes', []) if not (isinstance(v,dict) and v.get('target')==CACHE_DIR)]
    if retained: frontend['volumes'] = retained
    else: frontend.pop('volumes', None)
    volumes = target.get('volumes', {})
    volumes.pop(ALIAS, None)
    if not volumes: target.pop('volumes', None)
    if previous_mount:
        if previous_mount.get('Type')!='volume' or previous_mount.get('RW') is not True:
            raise ValueError('Unexpected legacy cache mount; record its actual recovery configuration')
        attach(target,previous_mount.get('Name',''))
    recovery_path.write_text(json.dumps(target))
    return [*compose[:-1], str(recovery_path)]
