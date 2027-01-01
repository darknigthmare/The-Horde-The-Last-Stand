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
    ".agents/skills/gamefactory-3a/SKILL.md": (2964, "ae992863367ae432d42628adceee18b020c7dfa2f0a874e122041f1c13effc01", "0d2c2623ed04d68f6731d717eef91201e62b42f5"),
    ".agents/skills/img2threejs/SKILL.md": (1698, "67a30c6350ecd86ae794c1ae71b9a2aaac1b8180a5e7b683520b7e7f4255194d", "d32490eb5aefc29b44280bc06d4940a27dbe2b75"),
    ".agents/skills/level-design-master/SKILL.md": (3172, "2d078b13da4202b8eeab18d4608ece62b7b9a25ecaab93a5bb6aa671213d5d09", "db9367c41b157d6937fc574755e3d77c78f8d924"),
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
    ".agents/skills/codeart2d/SKILL.md": (1979, "886ee631bc633c08ab17f00b5bdaedbb5a7f90197d23c4834c8ef0ebb605ccf0", "18f7c9c401f7baf4ea661cade92107d41fe84f07"),
    ".agents/skills/generate2dmap/SKILL.md": (1957, "ee17a2a7b596f59bc32eb34f2a1c45d842e73f14d83995db011da17a900bdb26", "3804e917c64b293504f4c7d24547d866aa0fb8fa"),
    ".agents/skills/generate2dmedia/SKILL.md": (1936, "cdb1cbdc85aac1be98b01d4b20bb2e9a4d373ff7fd0a393a016747d0c25b358b", "bbf6676316ee525ace15e3adc0c2cce332810a59"),
    ".agents/skills/generate2dsprite/SKILL.md": (1984, "57fb890b874a6481e9ca8472ec5e3ec9ef63f40f626c67ad7d60b4f6faf28897", "c07119555e44aeaed5df811da388233e20dd9378"),
    ".agents/skills/nextgen-contextual-tech/SKILL.md": (5663, "c517122af6ff647fd0b136565192b6f758f74380d7272a0c94187d0a6cfc80af", "1349867d92c863e85fd42dd93359432764ee3999"),
    ".agents/skills/nextgen-contextual-tech/UPSTREAM.md": (141, "80837600f850b37e7f83d431d64b83a2c533b6a49158ebb575b4347611b534ba", "0d7af4db10e7aabda574f214be94adf163a9841c"),
    ".agents/skills/nextgen-contextual-tech/assets/audit.schema.json": (1165, "4a07962903d729717017b4a9ebc4c041fcf560bc316e3404fe8f9fc44779223d", "faee7ba2c71c7660060fbb3013553adf646951af"),
    ".agents/skills/nextgen-contextual-tech/assets/technology-registry.json": (7429, "60f4538de4299885ca7c8709d33934074b0f5e32103aea4fc1319ad0b2f58431", "7b3ac4c4073c23442b24757c3686bffd63050312"),
    ".agents/skills/nextgen-contextual-tech/references/aaa-audit.md": (826, "622cc43b4e620aa7a44f26b30b3d9a32d587f5e58469690213ae0289ce199647", "c020f3072774fdacb3374b01ce9996ee0cdbf162"),
    ".agents/skills/nextgen-contextual-tech/references/activation-tests.md": (648, "17b1bfd1e21fc2d1958ec509a753f00cc7b522343af8d89afff0dc265b3a25af", "18734a36378c7e75ea51ace458c934a393313d5e"),
    ".agents/skills/nextgen-contextual-tech/references/adaptive-quality.md": (498, "9b6706c75094d31a4f5409f89ae2885b13603175f71182be418824ff51a0c1ac", "011d89dee16b91342937edeeaefeb1feb2e90d3b"),
    ".agents/skills/nextgen-contextual-tech/references/advanced-discovery.md": (739, "21a7dd095cd077c242f95736c96b4e672f2dd08e78e3dd19ee8519b378d0f570", "50a21240b3e93c4829da78a3eefca4109ce02094"),
    ".agents/skills/nextgen-contextual-tech/references/asset-pipeline.md": (640, "ec8e4479605f9151f4d413de50d35cc96be9a6ce45b9fff663b7569e2c38ad43", "74dd765d41fce45274a5ebb73d6cbc75b73468e7"),
    ".agents/skills/nextgen-contextual-tech/references/catalog.md": (2763, "2580b317c51e161bc5a34f67807c55ac1e616244efdfb11815ebe3797cc747c6", "f77ed936615b3586d160292fc9e78206e4c73c70"),
    ".agents/skills/nextgen-contextual-tech/references/dependencies.md": (853, "65e1a9fbb75e714cb940100f5edf09a640b8fc0daac5ba9db4b2367441060f4c", "192e766fb80723432db64de5c1dba8d9deaaeaea"),
    ".agents/skills/nextgen-contextual-tech/references/deployment.md": (660, "423127c81cd1e47e13826a4f0b4ab5306aba78f2d23fda6bfdcf3c56adc471a6", "c127578a8831205b5240340e450dfaa0c5208625"),
    ".agents/skills/nextgen-contextual-tech/references/discovery-matrix.md": (674, "7b6d79060818bfe12a0985f149f28ffd7c00a967e24acfb023e7138444421c8c", "e810c80dc14345775ee933d83e2b8ca12c1f597c"),
    ".agents/skills/nextgen-contextual-tech/references/engines.md": (1608, "4d33d8e89b07bc52fe3f5fa99df35cb255d95c5504a3be20b0b080d1c3b089b0", "fb7a238b84f2b29f1c0752fc8c36c5c992feafd4"),
    ".agents/skills/nextgen-contextual-tech/references/genres.md": (1447, "b69def3077ece02e4100523e3b5fcf40da7ca4459de9509ee6aee7759ca6b13f", "5583b0b960ed717d3c5b2a982f6d44cba74e9ae2"),
    ".agents/skills/nextgen-contextual-tech/references/knowledge-feedback.md": (526, "0053ca10c025ffd682f40cde30b78b97352537fd931440b3053be1a2faf5e6d0", "4b72f8b732962e1bf778b3ef9c77780fbd29fe49"),
    ".agents/skills/nextgen-contextual-tech/references/modernization.md": (565, "cab66ef114b62177b1bdc47839a022e395776770f505a0b27edde814d101b20a", "f91f6668cbc471973fc24659cce7ce5139719fd8"),
    ".agents/skills/nextgen-contextual-tech/references/platforms.md": (986, "b1d13a6839de6069e4672cb98c7b232a841fbb97949fa55e69e343e12d677dbc", "cc7f8815573aa4701bac4b845fd261f2d3d2cea8"),
    ".agents/skills/nextgen-contextual-tech/references/quality-gates.md": (720, "10f3dd583cb46112d4810f4b2772b095a991b6448dba65786eaaf2ec49267eb8", "2e82b4cc71bfc378a691ca0e69185daf07f532e0"),
    ".agents/skills/nextgen-contextual-tech/references/regression.md": (523, "b0052cce550a3c66c12623701f78ae35004eba114ccdfa5006b5c828bf2c1c03", "f1b77c9c4ae172061560d142dcdf4dcf3ed162e9"),
    ".agents/skills/nextgen-contextual-tech/references/reuse.md": (812, "25aab8eed3a1de1f8b7d7edc809d320c253274334f4f9f7026c2e4b96a3bafa6", "af3a7ff00a4f24a0853d37c6685d7b12e7353ae6"),
    ".agents/skills/nextgen-contextual-tech/references/runtime.md": (653, "19b1dc0a825763e1f95dcb829578106c5d54051213569e559104b45b34900917", "e0737187f7a5ab1a13cfda20eed8e6fc659d270d"),
    ".agents/skills/nextgen-contextual-tech/references/technology-watch.md": (623, "128b2add109940e8dd8b60744dfb177ac8bf1743f567cc119f31f8a35e0d5bad", "4c673bb6a28223dd2839e76c942cd6652befc838"),
    ".agents/skills/nextgen-contextual-tech/references/validation.md": (1421, "e7400c4819e702851759a4ffd0cab49884cda922ce7e3dd7fcff663ccac993ab", "8384d82b0626ebad1c5810c89b06fd3fa662cbe4"),
    ".agents/skills/nextgen-contextual-tech/scripts/audit_technologies.py": (2151, "97120526e15ee1dcbb9403a34cd7f5220b584eaa8632d26aebea78c18721c511", "1f2ca89c0f5f43a3094ab1918dc7915729c69011"),
    ".agents/skills/nextgen-contextual-tech/scripts/compare_benchmarks.py": (1781, "291afdf1c018a70db1b518b60a59768571a636bbc3073e308509c58e31664112", "a08bab7af874bfe81c0bfca5f663823ce17f6e01"),
    ".agents/skills/nextgen-contextual-tech/scripts/detect_project.py": (1508, "7fef667c67774a1194424c64cce858414f326aec0bfcd8fda55d38cb8d0277e6", "463d486dc2a679e2d2ceb9e9c0d8c19edd72c0a9"),
    ".agents/skills/nextgen-contextual-tech/scripts/install.py": (1103, "0f46b5c2339b3d17deb681b5293537bbd6472ca9554d4d2e16e5a3c5ac52792a", "ac0703f2286aa0bb73f41752aa8e3dade41e8ef8"),
    ".agents/skills/nextgen-contextual-tech/scripts/plan_update.py": (1516, "49fc0292075df7285d50320165a1e0f55ff8923601c93d104a96c9fbe7bd37ef", "fe7a58401c2d6fa189f79c0c87a79087da2846b6"),
    ".agents/skills/nextgen-contextual-tech/scripts/recommend.py": (1504, "854a1f4781381b2bd236051a8933ef4084e50b6fc3f4dbb305f3cdcbb78ebac2", "424c26b4d6b095a9eda74a619ad31be2f2f561e2"),
    ".agents/skills/nextgen-contextual-tech/scripts/report.py": (934, "70322f481735e4a41d532be7645d4c89733a48d3ccd24fbd35c797fe3bd3b0bf", "23fd357bbd8485f017e7e03ee12e41a556c40899"),
    ".agents/skills/nextgen-contextual-tech/scripts/scan_projects.py": (824, "70766b257aa0a372c282a17c5ac5b05a29ed411c6cba09739e3e3fc7a5cebda4", "664f410e14a6a9aaa5bde471e8515795a1bce9f3"),
    ".agents/skills/nextgen-contextual-tech/scripts/stage_update.py": (2009, "65c87a20723448d3bf646aeaaefe8729304938b26b7b885d832b842edf18e03d", "df5f8f80ce1beecf86af9f7a379836d8d77df68f"),
    ".agents/skills/nextgen-contextual-tech/scripts/validate_registry.py": (1919, "7bb22b8b71f88b185e43ee79c9c0f8e89a4dd63835971a31adee5f064fb7566f", "ce03a00ddbf7fd906b6f61bc50ccca946c5fbc2a"),
    ".agents/skills/nextgen-contextual-tech/scripts/validate_skill.py": (1257, "df022c6900d2da8bdb0e79cdcd223301fdd4b127aa245e107f0475966752cf65", "ee9769dbc191eeac2007e173a958192a50b49858"),
    ".agents/skills/video2dsprite/SKILL.md": (1938, "8c85e9d3c19ac9343a699d1c0491999f3ea8570b70b384cbc434d6781dc6d322", "387b6f2c8ee6aedb8025bc76b663ffda2f565467"),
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
    shared_names = {PurePosixPath(relative).parent.name for relative in shared if PurePosixPath(relative).name == "SKILL.md"}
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
