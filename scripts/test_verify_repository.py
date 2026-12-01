"""Independent project guides must not weaken the original upstream lock."""
import hashlib
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import verify_repository as verifier


class SharedGuideIntegrity(unittest.TestCase):
    def test_exact_bytes_and_git_identity(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            relative = ".agents/skills/fixture/SKILL.md"
            path = root / relative
            path.parent.mkdir(parents=True)
            data = b"---\nname: fixture\ndescription: fixture\n---\n"
            path.write_bytes(data)
            blob = b"blob " + str(len(data)).encode("ascii") + b"\0" + data
            pins = {relative: (len(data), hashlib.sha256(data).hexdigest(),
                               hashlib.sha1(blob).hexdigest())}
            with patch.object(verifier, "ROOT", root), patch.object(verifier, "SHARED_AGENT_FILES", pins):
                self.assertEqual(verifier.verify_shared_agent_files(), {relative})
                path.write_bytes(b"x" + data[1:])
                with self.assertRaisesRegex(ValueError, "Content differs"):
                    verifier.verify_shared_agent_files()
                path.write_bytes(data)
                pins[relative] = (len(data), hashlib.sha256(data).hexdigest(), "0" * 40)
                with self.assertRaisesRegex(ValueError, "Git blob differs"):
                    verifier.verify_shared_agent_files()
                path.unlink()
                with self.assertRaisesRegex(ValueError, "Missing or unsafe"):
                    verifier.verify_shared_agent_files()


if __name__ == "__main__":
    unittest.main()
