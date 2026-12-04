import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import frontend_image_cache as cache


OLD = "sha256:" + "1" * 64
NEW = "sha256:" + "2" * 64
VOLUME_A = "suneng-website-img-test-a"
VOLUME_B = "suneng-website-img-test-b"


class FrontendImageCacheTest(unittest.TestCase):
    def test_pinned_volume_survives_rollback_and_backend_only_releases(self):
        with TemporaryDirectory() as tmp:
            live = Path(tmp)
            pinned = {"services": {"frontend": {"image": OLD}}}
            cache.attach(pinned, VOLUME_A)
            (live / "verified-images.override.yml").write_text(json.dumps(pinned))
            (live / "shared").mkdir()
            registry = live / "shared" / "frontend-image-cache-bindings.json"
            registry.write_text(json.dumps({"schemaVersion": 1, "images": {NEW: VOLUME_B}}))
            self.assertEqual(cache.release_bindings(live, preserve_frontend=False),
                             {OLD: VOLUME_A, NEW: VOLUME_B})
            registry.write_text(json.dumps({"schemaVersion": 1, "images": {OLD: VOLUME_B}}))
            with self.assertRaises(ValueError):
                cache.release_bindings(live, preserve_frontend=False)
            self.assertEqual(cache.release_bindings(live, preserve_frontend=True), {OLD: VOLUME_A})

    def test_restore_uses_actual_previous_mount_and_preserves_other_services(self):
        with TemporaryDirectory() as tmp:
            live = Path(tmp)
            override = live / "target.json"
            old_override = live / "recover.json"
            extra_mount = {"type": "volume", "source": "other", "target": "/other"}
            target = {"services": {"frontend": {"image": NEW, "volumes": [extra_mount]},
                                   "backend": {"image": OLD}},
                      "volumes": {"other": {"external": True}}}
            cache.attach(target, VOLUME_B)
            override.write_text(json.dumps(target))
            args = ["docker", "compose", "-f", "base.yml", "-f", str(override)]
            for mounted in (False, True):
                mounts = [{"Type": "volume", "Name": VOLUME_A,
                           "Destination": cache.CACHE_DIR, "RW": True}] if mounted else []
                recovered = cache.recovery_compose(args, old_override, {"Image": OLD, "Mounts": mounts})
                self.assertEqual(recovered, [*args[:-1], str(old_override)])
                previous = json.loads(old_override.read_text())
                self.assertEqual(previous["services"]["backend"], target["services"]["backend"])
                self.assertEqual(previous["services"]["frontend"]["image"], OLD)
                self.assertIn(extra_mount, previous["services"]["frontend"]["volumes"])
                self.assertEqual(cache.ALIAS in previous["volumes"], mounted)
                if mounted:
                    self.assertEqual(previous["volumes"][cache.ALIAS]["name"], VOLUME_A)

    def test_same_image_cannot_change_its_cache(self):
        correct = {"Destination": cache.CACHE_DIR, "Type": "volume", "Name": VOLUME_A, "RW": True}
        cache.check_same_image_binding(VOLUME_A, [correct])
        cache.check_same_image_binding(None, [])
        for expected, mounts in [(VOLUME_A, []), (None, [correct]), (VOLUME_B, [correct]),
                                 (None, [dict(correct, Type="bind", Name=None)]),
                                 (VOLUME_A, [dict(correct, RW=False)])]:
            with self.subTest(expected=expected, mounts=mounts), self.assertRaises(ValueError):
                cache.check_same_image_binding(expected, mounts)

if __name__ == "__main__":
    unittest.main()
