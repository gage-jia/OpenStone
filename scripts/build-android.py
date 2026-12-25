#!/usr/bin/env python3
"""Build and verify a local, signed OpenStone APK with Python 3.9+, JDK 17 and SDK 35."""

import argparse
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "App"
SOURCE = ROOT / "android/app/src/main"
ICON = APP / "Assets.xcassets/AppIcon.appiconset/Icon.png"
CARD = re.compile(r"Cards/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*[.](webp|png|jpe?g)")
KEY_ALIAS = "openstone"


def run(*args, env=None):
    subprocess.run([str(item) for item in args], check=True, env=env)


def android_tools():
    sdk = Path(os.getenv("ANDROID_HOME") or os.getenv("ANDROID_SDK_ROOT") or Path.home() / "Android/Sdk")
    jar = Path(os.getenv("ANDROID_JAR", sdk / "platforms/android-35/android.jar"))
    tools = Path(os.getenv("ANDROID_BUILD_TOOLS", sdk / "build-tools/35.0.0"))
    if "JAVA_HOME" in os.environ:
        os.environ["PATH"] = str(Path(os.environ["JAVA_HOME"]) / "bin") + os.pathsep + os.environ["PATH"]
    if not jar.is_file() or not tools.is_dir():
        sys.exit("Set ANDROID_HOME to an SDK with platforms/android-35 and build-tools/35.0.0.")
    if not shutil.which("javac") or not shutil.which("keytool"):
        sys.exit("Set JAVA_HOME to a JDK 17 installation.")
    paths = {}
    for name in ("aapt2", "d8", "zipalign", "apksigner"):
        path = shutil.which(name, path=str(tools))
        if not path:
            sys.exit(f"Missing {name} in {tools}")
        paths[name] = path
    return jar, tools, paths


def signing_key():
    # Keep personal signing material outside the source tree, including build outputs.
    base = Path.home() / ("Library/Application Support" if sys.platform == "darwin" else ".local/share")
    folder = Path(os.getenv("OPENSTONE_SIGNING_DIR", base / "OpenStone/android")).expanduser().resolve()
    if folder == ROOT or ROOT in folder.parents:
        sys.exit("OPENSTONE_SIGNING_DIR must be outside this project.")
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    store, password = folder / "OpenStone.p12", folder / "password"
    if not store.exists() and not password.exists():
        secret = secrets.token_urlsafe(32)
        with password.open("x", encoding="ascii") as file:
            file.write(secret)
        run("keytool", "-genkeypair", "-keystore", store, "-alias", KEY_ALIAS,
            "-keyalg", "RSA", "-keysize", "3072", "-validity", "10000", "-storetype", "PKCS12",
            "-dname", "CN=OpenStone Local", "-storepass:env", "LOCAL_APK_PASSWORD",
            "-noprompt", env=dict(os.environ, LOCAL_APK_PASSWORD=secret))
        print(f"New signing key. Back up the private directory securely: {folder}")
    if not store.is_file() or not password.is_file():
        sys.exit(f"Incomplete signing identity. Restore both OpenStone.p12 and password in {folder}.")
    return store, password


def collect_assets(practice):
    if not ICON.is_file():
        sys.exit(f"Missing app icon: {ICON}")
    entry = (ROOT if practice else APP) / "index.html"
    if entry.is_symlink() or not entry.is_file():
        sys.exit(f"Missing local page: {entry}")
    page = entry.read_bytes()
    full_page = b'id="arenaRules"' in page
    if practice:
        if full_page:
            sys.exit("Refusing to include a private game page in the practice APK.")
        return page, []
    if not full_page:
        sys.exit("Build the full App/index.html first, or use --practice.")
    images = []
    for card in sorted((APP / "Cards").rglob("*")):
        if card.suffix.lower() not in {".webp", ".jpg", ".jpeg", ".png"}:
            continue
        relative = card.relative_to(APP).as_posix()
        if card.is_symlink() or APP.resolve() not in card.resolve().parents or not CARD.fullmatch(relative):
            sys.exit(f"Unsupported card path: {relative}")
        images.append((card, "assets/" + relative))
    if not images:
        sys.exit("Missing local images under App/Cards. For the standalone practice page use --practice.")
    return page, images


def manifest_for(work, practice):
    source = SOURCE / "AndroidManifest.xml"
    if not practice:
        return source
    # Keep the launcher class, but isolate the practice app's WebView data and updates.
    namespace = "http://schemas.android.com/apk/res/android"
    ET.register_namespace("android", namespace)
    tree = ET.parse(source)
    tree.getroot().set("package", "dev.openstone.game.practice")
    tree.find("application").set(f"{{{namespace}}}label", "OpenStone Practice")
    manifest = work / "AndroidManifest.xml"
    tree.write(manifest, encoding="utf-8", xml_declaration=True)
    return manifest


def build(work, output, practice):
    page, images = collect_assets(practice)
    jar, tools, exe = android_tools()
    classes, dex = work / "classes", work / "dex"
    drawable = work / "res/drawable-xxxhdpi"
    for folder in (classes, dex, drawable):
        folder.mkdir(parents=True)
    shutil.copyfile(ICON, drawable / "openstone.png")
    resources = work / "compiled.zip"
    raw, aligned, signed = work / "raw.apk", work / "aligned.apk", work / "signed.apk"
    run(exe["aapt2"], "compile", "--dir", work / "res", "-o", resources)
    run(exe["aapt2"], "link", "-I", jar, "--manifest", manifest_for(work, practice),
        "-o", raw, resources)
    bootclasspath = os.pathsep.join([str(jar), str(tools / "core-lambda-stubs.jar")])
    run("javac", "-proc:none", "-encoding", "UTF-8", "-source", "8", "-target", "8",
        "-bootclasspath", bootclasspath, "-d", classes, *sorted((SOURCE / "java").rglob("*.java")))
    run(exe["d8"], "--release", "--min-api", "26", "--lib", jar, "--output", dex,
        *sorted(classes.rglob("*.class")))
    with zipfile.ZipFile(raw, "a", allowZip64=False) as package:
        package.write(dex / "classes.dex", "classes.dex")
        package.writestr("assets/index.html", page, zipfile.ZIP_DEFLATED)
        for image, name in images:
            package.write(image, name)
    run(exe["zipalign"], "-f", "4", raw, aligned)
    store, password = signing_key()
    run(exe["apksigner"], "sign", "--ks", store, "--ks-key-alias", KEY_ALIAS,
        "--ks-pass", f"file:{password}", "--v4-signing-enabled", "false", "--out", signed, aligned)
    run(exe["apksigner"], "verify", "--verbose", signed)
    run(exe["zipalign"], "-c", "4", signed)
    with zipfile.ZipFile(signed) as package:
        bad = package.testzip()
        if bad:
            sys.exit(f"Corrupt APK entry: {bad}")
        expected = {"assets/index.html", *(name for _, name in images)}
        actual = {name for name in package.namelist() if name.startswith("assets/")}
        if actual != expected or package.read("assets/index.html") != page:
            sys.exit("Unexpected APK content.")
    signed.replace(output)
    print(f"Verified {output} ({len(images)} card images, {output.stat().st_size / 1048576:.1f} MiB)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--practice", action="store_true",
                        help="Package only the standalone index.html, using an independent app ID.")
    parser.add_argument("--output", type=Path, help="Destination APK (default: dist/).")
    args = parser.parse_args()
    default = "OpenStone-practice.apk" if args.practice else "OpenStone.apk"
    output = (args.output or ROOT / "dist" / default).expanduser().absolute()
    if output.suffix.lower() != ".apk":
        sys.exit("Output must end with .apk")
    os.umask(0o077)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".openstone-", dir=output.parent) as tmp:
        build(Path(tmp), output, args.practice)


if __name__ == "__main__":
    main()
