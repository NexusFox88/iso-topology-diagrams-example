"""Build an isolated, dev-only copy of the experimental /q/arch endpoint."""

import json
import os
import subprocess
import sys
import tempfile
import zipfile
from hashlib import sha256
from pathlib import Path

VERSION = "4.0.2"
PIN = "caddd61f0df8b8f4cc344f37eb535d382d78538f"
PREFIX = "dev.shop"
RUNTIME = "parcel-architecture"
DEPLOYMENT = RUNTIME + "-deployment"


def install(repo, artifact, classes, dependencies):
    dest = repo / "dev/shop" / artifact / "1.0"
    dest.mkdir(parents=True, exist_ok=True)
    jar = dest / (artifact + "-1.0.jar")
    pom = jar.with_suffix(".pom")
    with zipfile.ZipFile(jar, "w", zipfile.ZIP_DEFLATED) as z:
        for item in sorted(classes.rglob("*")):
            if item.is_file():
                z.write(item, item.relative_to(classes))
    deps = "".join(
        f"<dependency><groupId>{g}</groupId><artifactId>{a}</artifactId>"
        f"<version>{v}</version></dependency>"
        for g, a, v in dependencies
    )
    pom.write_text(
        f"<project><modelVersion>4.0.0</modelVersion><groupId>{PREFIX}</groupId>"
        f"<artifactId>{artifact}</artifactId><version>1.0</version>"
        f"<dependencies>{deps}</dependencies></project>"
    )


def build(repo, src, temp):
    # Do not add the prototype menu, UI assets or ELK to the running application.
    # Keep the scanner, exporters, model, build steps for data and routes, and handler.
    text = (src / "ArchitectureProcessor.java").read_text()
    start = text.rindex(
        "    @BuildStep", 0, text.index("InternalPageBuildItem createPage")
    )
    end = text.index("    @BuildStep", start + 5)
    text = text[:start] + text[end:]
    text = "".join(
        line
        for line in text.splitlines(keepends=True)
        if not line.startswith(
            (
                "import io.quarkus.devui.deployment.InternalPageBuildItem;",
                "import io.quarkus.devui.spi.page.Page;",
            )
        )
    )
    processor = temp / "ArchitectureProcessor.java"
    processor.write_text(text)
    cp = os.pathsep.join(
        str(p)
        for p in sorted(repo.rglob("*.jar"))
        if not p.name.startswith("parcel-architecture")
        and not p.name.endswith(".pf.jar")
    )
    runtime, deployment = temp / "runtime", temp / "deployment"
    for folder in (runtime, deployment):
        (folder / "META-INF").mkdir(parents=True)
    compile_cmd = ["javac", "-proc:none", "--release", "21", "-parameters", "-cp"]
    subprocess.run(
        [*compile_cmd, cp, "-d", runtime, src / "ArchitectureHandler.java"], check=True
    )
    # A DataSource injection creates a non-class database node before addEntityRelations.
    # Jandex refuses getClassByName(null) for that external node on 4.0.2.
    scanner = temp / "ArchitectureScanner.java"
    original = (src / scanner.name).read_text()
    needle = "            ClassInfo clazz = index.getClassByName(node.className);"
    if needle not in original:
        raise ValueError("Unexpected scanner revision")
    mode = os.environ.get("ARCH_SCANNER", "guarded")
    if mode not in ("original", "guarded"):
        raise ValueError("ARCH_SCANNER must be original or guarded")
    print(f"Building the {mode} scanner at {PIN}", flush=True)
    if mode == "guarded":
        original = original.replace(
            needle,
            "            if (node.className == null) {\n"
            "                continue;\n            }\n" + needle,
            1,
        )
    scanner.write_text(original)
    sources = [
        src / ("Architecture" + name + ".java")
        for name in ("Model", "ModelBuildItem", "Exporter")
    ]
    subprocess.run(
        [
            *compile_cmd,
            str(runtime) + os.pathsep + cp,
            "-d",
            deployment,
            processor,
            scanner,
            *sources,
        ],
        check=True,
    )
    (runtime / "META-INF/quarkus-extension.properties").write_text(
        f"deployment-artifact={PREFIX}:{DEPLOYMENT}:1.0\n"
    )
    (deployment / "META-INF/quarkus-build-steps.list").write_text(
        "io.quarkus.devui.deployment.menu.ArchitectureProcessor\n"
    )
    install(repo, RUNTIME, runtime, [("io.quarkus", "quarkus-vertx-http", VERSION)])
    install(
        repo,
        DEPLOYMENT,
        deployment,
        [
            (PREFIX, RUNTIME, "1.0"),
            ("io.quarkus", "quarkus-vertx-http-deployment", VERSION),
            ("io.quarkus", "quarkus-arc-deployment", VERSION),
        ],
    )


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(
            "Usage: python3 bridge.py ISOLATED_MAVEN_REPOSITORY [PROTOTYPE_JAVA_DIR]"
        )
    repo = Path(sys.argv[1]).resolve()
    with tempfile.TemporaryDirectory() as d:
        src = (
            Path(sys.argv[2]).resolve() if len(sys.argv) == 3 else Path(d) / "upstream"
        )
        if len(sys.argv) == 2:
            src.mkdir()
        for rel, checksum in json.loads(
            Path(__file__).with_name("upstream.json").read_text()
        ).items():
            path = src / Path(rel).name
            if len(sys.argv) == 2:
                url = (
                    f"https://raw.githubusercontent.com/SiteNetSoft/quarkus/{PIN}/{rel}"
                )
                subprocess.run(
                    [
                        "curl",
                        "--fail",
                        "--silent",
                        "--show-error",
                        "--retry",
                        "2",
                        "--max-time",
                        "45",
                        url,
                        "-o",
                        path,
                    ],
                    check=True,
                )
            if sha256(path.read_bytes()).hexdigest() != checksum:
                sys.exit(f"Unexpected source content: {path.name}")
        build(repo, src, Path(d))
