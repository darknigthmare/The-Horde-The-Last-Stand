#!/usr/bin/env python3
"""Check the current release and pinned guides without changing their files."""

import argparse
import ast
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath


ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "game"
OBSCURA_FILES = {
    ".agents/skills/obscura/LICENSE": (11324, "50e6751797c50dedd75ef1b8a0d9e42f5f8472e9fbce91f34718e9f97b0c780a"),
    ".agents/skills/obscura/SKILL.md": (5976, "2ab71d43ffa87c4d0fa0efcd895258a7319592f4949bf18a2294a9953ad9a065"),
    ".claude/skills/obscura/LICENSE": (11324, "50e6751797c50dedd75ef1b8a0d9e42f5f8472e9fbce91f34718e9f97b0c780a"),
    ".claude/skills/obscura/SKILL.md": (5976, "2ab71d43ffa87c4d0fa0efcd895258a7319592f4949bf18a2294a9953ad9a065"),
    ".ai-tools/obscura/README.md": (4795, "c856d14393876f06b04d579a4ea7e34add28522f943ffcf8edca0c105314ed6d"),
    ".ai-tools/obscura/source.json": (2801, "272e03889f6bf42c5c77bb8718f49954d858d839266f7e4f6103d84d92e23368"),
}
OBSCURA_AGENT_FILES = {path for path in OBSCURA_FILES if path.startswith(".agents/")}

# Additional project-level guides are independently pinned; the original
# upstream guide lock and Obscura package remain byte-identical.
SHARED_AGENT_FILES = {
    ".agents/skills/3dviz-pro-max/SKILL.md": (768, "b913006a0b9dcfde5c0449d4e75daf04b08fd8436884ef832f5c3e00f4128d3f", "930e615542452413d1c4f977a7bae02cdbf576c1"),
    ".agents/skills/codegraph/SKILL.md": (2694, "2a82ade99baa4d26146de2cf6ffc0bc76c75092eaf684ac468e13d2b0b3aa450", "65cdb95664c67a821214b50701d22201a9a57d60"),
    ".agents/skills/fidelity-followers/SKILL.md": (3207, "51d414557d27518fc80f0465be514b9c3132651a6380fc7b65162dd4717d11f9", "4f391b51f932248d8d882952ec3698652ecfa219"),
    ".agents/skills/gamedev-router/SKILL.md": (2138, "10c030d50d73e791cc76ea981114b08c05c31546559cb61b64bb64ad54dda385", "3c6062670d61c9fc55b956165f787f84ed017fe5"),
    ".agents/skills/sand3d/SKILL.md": (3344, "ea2a0689667178cb8bd735139cc3e94a008ecf88230405dd379c45129eb85674", "bd32acf413102953b901cde980862ace3b87a078"),
    ".agents/skills/speckit-analyze/SKILL.md": (12045, "1b1233a3a92cba277cc3f80533b3999a3194f2566b569e1deefad304fad3530a", "94d794ebb1d49cac7dac4948875b127cb3a3bf7d"),
    ".agents/skills/speckit-checklist/SKILL.md": (22662, "cf754e4fdb350bac26b0955b0af06bf4ac8f8ff0907e6db696e8f93b06844273", "5b3de7f83180cb6b87f2d8383111ff74a61a10d8"),
    ".agents/skills/speckit-clarify/SKILL.md": (19713, "569c830d56f4d7b6a0ee6f6c6741820472724a8d1f6021912b44cd55888a8fcd", "f6230d59f4fe490bfb8cd843f026f5f98b46a223"),
    ".agents/skills/speckit-constitution/SKILL.md": (10524, "06bf15100066a86df4c5edfac35b16ecfe216751bdbc68db2d98357e9e751508", "b43f9b0fb3fee0ba2c925f6e3847e698d0e792bf"),
    ".agents/skills/speckit-converge/SKILL.md": (13465, "dc28f28b48f7c74f3828404f0832504358da358d631b12d7dab06266546504a0", "25f0b90d365046ecf4cef08c05bfa1de6ee85844"),
    ".agents/skills/speckit-implement/SKILL.md": (13091, "ca79e1f816ede6230466e04249be8d3a1f396a9ea2f4c8e8ffc4af3ca5afda8e", "d5ab23f45ad74fff2fa539528174717b94ad68da"),
    ".agents/skills/speckit-plan/SKILL.md": (8243, "dffe72852101b265bd93461691caec528b3e0d06459fc7f8d543191cdabe714e", "e79eca83309b2e5ecc3c589ce997738dbb38e6aa"),
    ".agents/skills/speckit-specify/SKILL.md": (19021, "68e3e7d68ddd87608f1910f616dc8639c059ff577c5789736db71ead1c45a70e", "cf3340f4a308997092dc0bbe943123ba7149b6d5"),
    ".agents/skills/speckit-tasks/SKILL.md": (11586, "50612808eaee6c5fe32c64329661ba4d833d03fcbf9d7d318ea158e89eb30712", "98ce1f90c5d4298d295fae9eb7c9a761f5c6d924"),
    ".agents/skills/speckit-router/SKILL.md": (1636, "7fc77da62aa67001570fa86f37ae60d0728d6f77425339b83d94bc785657bd81", "d7109b4271cad6cf69fbb0e7664aed07961dc1de"),
    ".agents/skills/speckit-workflow/SKILL.md": (717, "ce6febc8d2a46bf1ce67c49d8dbfb04d43afb70d941751ab8eee68c689e7db32", "61c42ea11afb542c92517dd9d1059545b48aabca"),
    ".agents/skills/caveman/SKILL.md": (4678, "415d43518f2b1a9498c15a445d4657117b129ee5e81b19454ce348439cc6672b", "9a94044529e5ee1576361c891b4a271504518e6f"),
    ".agents/skills/claude-mem/SKILL.md": (9473, "121b1af345e8bbd82d1b5a1f3ab433a81b44dea316aeb32e04151cf3eba1da67", "cea79b6b64c7c411e950577a02b8c6d332813382"),
    ".agents/skills/ponytail/SKILL.md": (3496, "9badd22a32e19cb884e46dfa8d3aae82bb81dfa5484105b8b4f0262df823a509", "d64edd32265ba21cbf5270158f04e97d96925f27"),
    ".agents/skills/spritecast/SKILL.md": (4628, "61d636d69674e712e1e0e66f7080410808c20f4d3d32cb947e8f7c2f46f07767", "7b7ed7b1971a921994e8630800d4892ebf069261"),
}


def safe_file(base, relative):
    name = PurePosixPath(relative)
    if name.is_absolute() or ".." in name.parts:
        raise ValueError(f"Unsafe manifest path: {relative}")
    path = base / Path(*name.parts)
    if not path.is_file() or path.is_symlink() or base.resolve() not in path.resolve().parents:
        raise ValueError(f"Missing or unsafe file: {relative}")
    return path


def verify_bytes(path, size, sha256, git_blob_sha=None):
    data = path.read_bytes()
    if len(data) != size or hashlib.sha256(data).hexdigest() != sha256:
        raise ValueError(f"Content differs from manifest: {path.relative_to(ROOT)}")
    if git_blob_sha:
        blob = b"blob " + str(len(data)).encode("ascii") + b"\0" + data
        if hashlib.sha1(blob).hexdigest() != git_blob_sha:
            raise ValueError(f"Git blob differs from upstream: {path.relative_to(ROOT)}")


def verify_game():
    manifest = json.loads((GAME / "MANIFEST_SHA256.json").read_text(encoding="utf-8"))
    expected = set()
    for item in manifest["files"]:
        if item["path"] in expected:
            raise ValueError(f"Duplicate game path: {item['path']}")
        expected.add(item["path"])
        verify_bytes(safe_file(GAME, item["path"]), item["bytes"], item["sha256"])
    expected.add("MANIFEST_SHA256.json")
    actual = {p.relative_to(GAME).as_posix() for p in GAME.rglob("*") if p.is_file()}
    if actual != expected:
        raise ValueError(f"Game inventory differs: missing={sorted(expected-actual)}, extra={sorted(actual-expected)}")
    return {"version": manifest["version"], "hashed_files": len(manifest["files"]), "total_files": len(actual)}


def verify_shared_agent_files():
    for relative, (size, sha256, git_blob_sha) in SHARED_AGENT_FILES.items():
        verify_bytes(safe_file(ROOT, relative), size, sha256, git_blob_sha)
    return set(SHARED_AGENT_FILES)


def verify_skills():
    lock = json.loads((ROOT / ".agents/gamedev-skills.lock.json").read_text(encoding="utf-8"))
    expected = set()
    for item in lock["files"]:
        if item["path"] in expected:
            raise ValueError(f"Duplicate skill path: {item['path']}")
        expected.add(item["path"])
        verify_bytes(safe_file(ROOT, item["path"]), item["size_bytes"], item["sha256"], item["git_blob_sha"])
    shared = verify_shared_agent_files()
    if expected & shared or OBSCURA_AGENT_FILES & shared:
        raise ValueError("Independent guide inventories overlap")
    actual = {p.relative_to(ROOT).as_posix() for p in (ROOT / ".agents").rglob("*") if p.is_file()}
    combined = expected | {".agents/gamedev-skills.lock.json"} | OBSCURA_AGENT_FILES | shared
    if actual != combined:
        raise ValueError(f"The installed guide inventory differs: missing={sorted(combined-actual)}, extra={sorted(actual-combined)}")
    names = set(lock["selection"])
    found = {p.parent.name for p in (ROOT / ".agents/skills").glob("*/SKILL.md")}
    shared_names = {PurePosixPath(relative).parent.name for relative in shared}
    if found != names | {"obscura"} | shared_names:
        raise ValueError("Selected skills and installed SKILL.md files differ")
    local_references = 0
    for name in sorted(names):
        skill = ROOT / ".agents/skills" / name / "SKILL.md"
        text = skill.read_text(encoding="utf-8")
        front = re.match(r"\A---\r?\n(.*?)\r?\n---(?:\r?\n|\Z)", text, re.S)
        if not front or not re.search(r"^name:\s*" + re.escape(name) + r"\s*$", front[1], re.M):
            raise ValueError(f"Invalid skill name/frontmatter: {name}")
        if not re.search(r"^description:\s*\S", front[1], re.M):
            raise ValueError(f"Missing skill description: {name}")
        # Fenced examples also name hypothetical game assets, not bundled resources.
        prose = re.sub(r"```[\s\S]*?```", "", text)
        for relative in set(re.findall(r"(?:references|assets|scripts)/[\w./-]+\.[\w]+", prose)):
            safe_file(skill.parent, relative)
            local_references += 1
    python_files = list((ROOT / ".agents/skills").rglob("*.py"))
    for path in python_files:
        ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    return {"skills": len(names), "upstream_files": len(expected), "independent_shared_guides": len(shared), "local_references": local_references,
            "python_scripts_parsed": len(python_files), "revision": lock["upstream"]["revision"]}


def verify_obscura():
    """Validate the independent package without changing the gamedev guide lock."""
    for relative, (size, sha256) in OBSCURA_FILES.items():
        verify_bytes(safe_file(ROOT, relative), size, sha256)
    directories = {str(PurePosixPath(path).parent) for path in OBSCURA_FILES}
    actual = {
        path.relative_to(ROOT).as_posix()
        for directory in directories
        for path in (ROOT / directory).rglob("*")
        if path.is_file()
    }
    if actual != set(OBSCURA_FILES):
        raise ValueError("The independent Obscura package inventory differs")
    source = json.loads((ROOT / ".ai-tools/obscura/source.json").read_text(encoding="utf-8"))
    return {"files": len(OBSCURA_FILES), "client_copies": len(source["installation"]["copies"]),
            "repository": source["repository"], "revision": source["commit"],
            "binary_installed": source["installation"]["binary_installed_by_this_integration"]}


def verify_build_and_syntax():
    if not shutil.which("node"):
        raise RuntimeError("Node.js is required for the build and JavaScript checks")
    with tempfile.TemporaryDirectory(prefix="the-horde-verification-") as directory:
        temp = Path(directory)
        shutil.copy2(GAME / "build.mjs", temp / "build.mjs")
        (temp / "base").mkdir()
        shutil.copy2(GAME / "base/0.40.7.html", temp / "base/0.40.7.html")
        shutil.copytree(GAME / "src", temp / "src")
        build = subprocess.run(["node", str(temp / "build.mjs")], cwd=temp, check=True,
                               capture_output=True, text=True)
        outputs = ["JOUER_DERNIERE_LIGNE.html", "rapports/PATCHES_0_48_0.json"]
        for relative in outputs:
            if (temp / relative).read_bytes() != (GAME / relative).read_bytes():
                raise ValueError(f"Build output differs from the shipped release: {relative}")
        html = (temp / outputs[0]).read_text(encoding="utf-8")
        scripts = re.findall(r"<script(?:\s[^>]*)?>([\s\S]*?)</script>", html, re.I)
        checked = 0
        for index, source in enumerate(scripts):
            if not source.strip():
                continue
            script = temp / f"inline-{index}.js"
            script.write_text(source, encoding="utf-8")
            subprocess.run(["node", "--check", str(script)], check=True, capture_output=True, text=True)
            checked += 1
    return {"identical_outputs": outputs, "inline_scripts_parsed": checked,
            "build": json.loads(build.stdout), "node_version": subprocess.check_output(["node", "--version"], text=True).strip()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, help="Optional JSON report outside game/ and .agents/")
    args = parser.parse_args()
    if args.report and any(args.report.resolve().is_relative_to(p.resolve()) for p in (GAME, ROOT / ".agents")):
        parser.error("Write the report outside the imported game and upstream guides")
    result = {"checked_at": datetime.now(timezone.utc).isoformat(), "checks": {}, "ok": False}
    try:
        for label, action in [("game_manifest", verify_game), ("obscura_package", verify_obscura),
                              ("gamedev_guides", verify_skills),
                              ("reproducible_build_and_syntax", verify_build_and_syntax)]:
            result["checks"][label] = action()
        result["ok"] = True
    except (ValueError, OSError, RuntimeError, KeyError, SyntaxError, subprocess.CalledProcessError) as error:
        result["error"] = str(error)
        if isinstance(error, subprocess.CalledProcessError):
            result["stderr"] = error.stderr
    output = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(output, encoding="utf-8")
    print(output, end="")
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
