#!/usr/bin/env python3
"""Rebuild the Naboot companion from an existing, compatible Android APK."""
import argparse
from base64 import b64encode
from copy import copy
import os
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent.parent
PACKAGE = "chat.woahelper.nabu"
VERSION = "1.5.1-nabu"


def run(*command, **options):
    return subprocess.run(command, check=True, **options)


def verify_base(aapt, apk):
    result = run(aapt, "dump", "badging", apk, capture_output=True, text=True)
    if not re.search(rf"^package: name='{re.escape(PACKAGE)}' versionCode='(?:52|53)' ", result.stdout, re.M):
        raise SystemExit("Use WOA Helper 1.5.0-nabu or Naboot 1.5.1-nabu as the base APK.")


def resource_input(base, target):
    with ZipFile(base) as original, ZipFile(target, "w", ZIP_DEFLATED) as subset:
        for name in original.namelist():
            if name in {"AndroidManifest.xml", "resources.arsc"} or name.startswith("res/"):
                subset.writestr(name, original.read(name))


def generate_widgets(base, work, resources):
    template = (ROOT / "widget/preview.template.html").read_text()
    with ZipFile(base) as apk:
        art = apk.read("assets/companion/assets/device/xiaomi-pad-5-800.webp")
    logo = (ROOT / "widget/naboot-mark.svg").read_bytes()
    preview = work / "widget/preview.html"
    preview.parent.mkdir()
    preview.write_text(template.replace("__DEVICE_ART__", "data:image/webp;base64," + b64encode(art).decode())
                               .replace("__NABOOT_MARK__", "data:image/svg+xml;base64," + b64encode(logo).decode()))
    renderer = ROOT / "widget/render.cjs"
    run("node", renderer, cwd=work)
    assert (resources / "res/drawable-nodpi/widget_design_default.png").exists()


def merge(base, compiled, replacements, destination):
    signature = re.compile(r"META-INF/(MANIFEST\.MF|[^/]+\.(RSA|DSA|EC|SF))$", re.I)
    with ZipFile(base) as original, ZipFile(compiled) as resources, ZipFile(destination, "w") as target:
        assets = {str(p.relative_to(replacements).as_posix()): p
                  for p in replacements.rglob("*") if p.is_file()}
        new_resources = {i.filename: i for i in resources.infolist() if not i.is_dir()}
        for entry in original.infolist():
            name = entry.filename
            if signature.fullmatch(name) or name in new_resources:
                continue
            if name in assets:
                target.write(assets.pop(name), name, compress_type=entry.compress_type)
                continue
            info = copy(entry)
            info.extra = b""
            if info.is_dir():
                target.writestr(info, b"")
                continue
            with original.open(entry) as source, target.open(info, "w") as result:
                shutil.copyfileobj(source, result, 1024 * 1024)
        for name, entry in new_resources.items():
            target.writestr(name, resources.read(entry), compress_type=entry.compress_type)
        for name, path in sorted(assets.items()):
            target.write(path, name, compress_type=ZIP_DEFLATED)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--base", required=True, type=Path)
    cli.add_argument("--output", required=True, type=Path)
    cli.add_argument("--apktool", required=True, type=Path, help="Path to the Apktool JAR")
    cli.add_argument("--build-tools", required=True, type=Path, help="Android SDK build-tools directory")
    cli.add_argument("--keystore", type=Path, help="Sign with this keystore. Omit it for an unsigned APK.")
    cli.add_argument("--framework-dir", type=Path, help="Optional Apktool framework cache")
    cli.add_argument("--work-dir", type=Path, help="Optional scratch directory")
    args = cli.parse_args()
    base, output = args.base.resolve(), args.output.resolve()
    tools = args.build_tools.resolve()
    if output.exists():
        cli.error("Choose an output path that does not exist.")
    verify_base(tools / "aapt2", base)

    with TemporaryDirectory(prefix="naboot-", dir=args.work_dir) as scratch:
        work = Path(scratch).resolve()
        framework = args.framework_dir.resolve() if args.framework_dir else work / "framework"
        framework.mkdir(parents=True, exist_ok=True)
        resources = work / "build/resources-src"
        input_apk, compiled = work / "resources-in.apk", work / "resources.apk"
        apktool = ["java", "-Djava.io.tmpdir=" + str(work), "-jar", args.apktool.resolve()]
        resource_input(base, input_apk)
        run(*apktool, "d", "--no-src", "-p", framework, "-o", resources, input_apk)
        shutil.copytree(ROOT / "android/res", resources / "res", dirs_exist_ok=True)
        strings = resources / "res/values/strings.xml"
        text = strings.read_text()
        text, count = re.subn(r'(<string name="app_name">)[^<]*(</string>)', r'\g<1>Naboot\2', text)
        if count != 1:
            raise SystemExit("Could not locate the Android app name.")
        strings.write_text(text)
        metadata = resources / "apktool.yml"
        yml = metadata.read_text()
        yml = re.sub(r"(?m)^(\s*versionCode:).+", r"\g<1> 53", yml)
        yml = re.sub(r"(?m)^(\s*versionName:).+", rf"\g<1> {VERSION}", yml)
        metadata.write_text(yml)
        replacements = work / "entries"
        shutil.copytree(ROOT / "companion", replacements / "assets/companion")
        generate_widgets(base, work, resources)
        run(*apktool, "b", "-f", "-p", framework, "--aapt", tools / "aapt2", "-o", compiled, resources)
        unaligned, aligned = work / "unaligned.apk", work / "aligned.apk"
        merge(base, compiled, replacements, unaligned)
        run(tools / "zipalign", "-P", "16", "-f", "4", unaligned, aligned)
        if args.keystore:
            signing = [tools / "apksigner", "sign", "--ks", args.keystore.resolve(),
                       "--v1-signing-enabled", "true", "--v2-signing-enabled", "true",
                       "--v3-signing-enabled", "true"]
            for flag, name in (("--ks-pass", "NABOOT_KEYSTORE_PASSWORD"), ("--key-pass", "NABOOT_KEY_PASSWORD")):
                if name in os.environ:
                    signing.extend([flag, f"env:{name}"])
            run(*signing, "--out", output, aligned)
            run(tools / "apksigner", "verify", output)
        else:
            shutil.copyfile(aligned, output)
    print(output)


if __name__ == "__main__":
    main()
