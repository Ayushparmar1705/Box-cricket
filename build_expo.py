#!/usr/bin/env python3
"""Automate Expo mobile app checks, EAS cloud build, and upload to expo.dev."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path
from typing import Any


PROJECT_DIR = Path(__file__).resolve().parent


def resolve_cli(binary_name: str, fallback_npx: list[str] | None = None) -> list[str]:
    """Resolve a CLI executable cleanly across Windows (.cmd/.exe) and POSIX."""
    resolved = shutil.which(binary_name)
    if resolved:
        return [resolved]

    if os.name == "nt":
        for ext in (".cmd", ".exe"):
            candidate = shutil.which(f"{binary_name}{ext}")
            if candidate:
                return [candidate]

    if fallback_npx is not None:
        npx_cmd = resolve_cli("npx")
        return [*npx_cmd, *fallback_npx]

    raise FileNotFoundError(
        f"Required CLI '{binary_name}' was not found on PATH. Please install Node.js / Expo CLI."
    )


def run_command(
    cmd: list[str],
    cwd: Path,
    *,
    capture_output: bool = False,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    """Execute a subprocess command and raise a clear error on failure."""
    print(f"\n> {' '.join(cmd)}")
    result = subprocess.run(
        cmd,
        cwd=str(cwd),
        text=True,
        encoding="utf-8",
        errors="replace",
        capture_output=capture_output,
        check=False,
    )
    if check and result.returncode != 0:
        if capture_output and result.stderr:
            print(result.stderr, file=sys.stderr)
        raise RuntimeError(f"Command failed with exit code {result.returncode}: {' '.join(cmd)}")
    return result


def parse_json_payload(raw_output: str) -> Any:
    """Extract the JSON object or array from CLI stdout that may include banners."""
    for start_char in ("[", "{"):
        idx = raw_output.find(start_char)
        if idx != -1:
            try:
                return json.loads(raw_output[idx:])
            except json.JSONDecodeError:
                continue
    return None


def ensure_dependencies(project_dir: Path) -> None:
    """Install npm dependencies if node_modules does not exist yet."""
    if (project_dir / "node_modules").is_dir():
        print("[1/5] Dependencies found (node_modules).")
        return

    print("[1/5] Installing npm dependencies...")
    npm_cmd = resolve_cli("npm")
    run_command([*npm_cmd, "install"], project_dir)


def run_preflight_checks(project_dir: Path, skip_checks: bool) -> None:
    """Run TypeScript typecheck and Expo ESLint before starting an EAS build."""
    if skip_checks:
        print("[2/5] Skipping TypeScript and ESLint checks (--skip-checks).")
        return

    print("[2/5] Running TypeScript check and Expo ESLint...")
    npx_cmd = resolve_cli("npx")
    run_command([*npx_cmd, "tsc", "--noEmit"], project_dir)
    run_command([*npx_cmd, "expo", "lint"], project_dir)


def ensure_eas_auth(eas_cmd: list[str], project_dir: Path, non_interactive: bool) -> str:
    """Verify Expo EAS authentication (or prompt login interactively)."""
    print("[3/5] Checking Expo EAS authentication...")
    whoami_res = run_command([*eas_cmd, "whoami"], project_dir, capture_output=True, check=False)
    lines = [
        line.strip()
        for line in (whoami_res.stdout or "").splitlines()
        if line.strip() and "eas-cli@" not in line and "npm install -g eas-cli" not in line
    ]

    if whoami_res.returncode == 0 and lines:
        account = lines[-1]
        print(f"Authenticated on expo.dev as: {account}")
        return account

    if non_interactive and not os.environ.get("EXPO_TOKEN"):
        raise RuntimeError(
            "Not logged in to Expo EAS. Run 'eas login' or set EXPO_TOKEN for --non-interactive."
        )

    print("Not logged in to Expo EAS. Launching 'eas login'...")
    run_command([*eas_cmd, "login"], project_dir)
    verify_res = run_command([*eas_cmd, "whoami"], project_dir, capture_output=True)
    account = (verify_res.stdout or "").strip().splitlines()[-1]
    print(f"Authenticated on expo.dev as: {account}")
    return account


def ensure_project_linked(eas_cmd: list[str], project_dir: Path, non_interactive: bool) -> str:
    """Ensure app.json has an EAS projectId linked to expo.dev."""
    app_json_path = project_dir / "app.json"
    app_data = json.loads(app_json_path.read_text(encoding="utf-8"))
    project_id = app_data.get("expo", {}).get("extra", {}).get("eas", {}).get("projectId")

    if project_id:
        print(f"[4/5] EAS project linked (projectId: {project_id}).")
        return str(project_id)

    print("[4/5] Linking project to expo.dev via 'eas init'...")
    init_cmd = [*eas_cmd, "init"]
    if non_interactive:
        init_cmd.append("--non-interactive")
    run_command(init_cmd, project_dir)

    app_data = json.loads(app_json_path.read_text(encoding="utf-8"))
    project_id = app_data.get("expo", {}).get("extra", {}).get("eas", {}).get("projectId")
    if not project_id:
        raise RuntimeError("Failed to find expo.extra.eas.projectId in app.json after eas init.")
    return str(project_id)


def fetch_latest_build(
    eas_cmd: list[str],
    project_dir: Path,
    platform: str,
    profile: str,
) -> dict[str, Any] | None:
    """Query the most recent EAS build matching platform and build profile."""
    list_cmd = [*eas_cmd, "build:list", "--limit", "1", "--json"]
    if platform != "all":
        list_cmd.extend(["--platform", platform])
    if profile:
        list_cmd.extend(["--build-profile", profile])

    res = run_command(list_cmd, project_dir, capture_output=True, check=False)
    if res.returncode != 0:
        return None
    payload = parse_json_payload(res.stdout or "")
    if isinstance(payload, list) and payload:
        return payload[0]
    return None


def download_artifact(artifact_url: str, dest_dir: Path, platform: str, profile: str) -> Path:
    """Download the built APK/AAB/IPA artifact from expo.dev."""
    dest_dir.mkdir(parents=True, exist_ok=True)
    url_path = artifact_url.split("?", 1)[0]
    ext = Path(url_path).suffix or (".apk" if platform == "android" else ".tar.gz")
    out_file = dest_dir / f"mobileapp-{platform}-{profile}{ext}"
    print(f"Downloading build artifact to {out_file}...")
    urllib.request.urlretrieve(artifact_url, out_file)
    return out_file


def build_and_upload(args: argparse.Namespace) -> int:
    """Run preflight checks and trigger EAS cloud build + upload to expo.dev."""
    ensure_dependencies(PROJECT_DIR)
    run_preflight_checks(PROJECT_DIR, args.skip_checks)

    eas_cmd = resolve_cli("eas", fallback_npx=["--yes", "eas-cli"])
    ensure_eas_auth(eas_cmd, PROJECT_DIR, args.non_interactive)
    ensure_project_linked(eas_cmd, PROJECT_DIR, args.non_interactive)

    print(f"[5/5] Uploading source and building on expo.dev ({args.platform} / {args.profile})...")
    build_cmd = [
        *eas_cmd,
        "build",
        "--platform",
        args.platform,
        "--profile",
        args.profile,
    ]
    if args.message:
        build_cmd.extend(["--message", args.message])
    if args.clear_cache:
        build_cmd.append("--clear-cache")
    if args.no_wait:
        build_cmd.append("--no-wait")
    if args.auto_submit:
        build_cmd.append("--auto-submit")
    if args.non_interactive:
        build_cmd.append("--non-interactive")

    run_command(build_cmd, PROJECT_DIR)

    latest = fetch_latest_build(eas_cmd, PROJECT_DIR, args.platform, args.profile)
    if latest:
        build_id = latest.get("id", "")
        status = latest.get("status", "")
        app_slug = latest.get("app", {}).get("slug", "mobileapp")
        owner = latest.get("app", {}).get("ownerAccount", {}).get("name")
        artifact_url = latest.get("artifacts", {}).get("buildUrl")

        print("\n=== expo.dev Build Summary ===")
        print(f"Build ID : {build_id}")
        print(f"Status   : {status}")
        if owner and build_id:
            print(f"Build UI : https://expo.dev/accounts/{owner}/projects/{app_slug}/builds/{build_id}")
        if artifact_url:
            print(f"Artifact : {artifact_url}")
            if args.download:
                saved = download_artifact(artifact_url, Path(args.download), args.platform, args.profile)
                print(f"Saved To : {saved}")

    print("\nExpo build & upload workflow finished successfully.")
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Build the Expo mobile app and upload it to expo.dev via EAS Build."
    )
    parser.add_argument(
        "--platform",
        choices=("android", "ios", "all"),
        default="android",
        help="Target build platform (default: android).",
    )
    parser.add_argument(
        "--profile",
        default="preview",
        help="Build profile from eas.json (default: preview).",
    )
    parser.add_argument(
        "-m",
        "--message",
        default="",
        help="Optional build message shown on expo.dev.",
    )
    parser.add_argument(
        "--skip-checks",
        action="store_true",
        help="Skip 'npx tsc --noEmit' and 'npx expo lint' before building.",
    )
    parser.add_argument(
        "--clear-cache",
        action="store_true",
        help="Clear EAS remote build cache before building.",
    )
    parser.add_argument(
        "--no-wait",
        action="store_true",
        help="Exit immediately after uploading and queueing the build on expo.dev.",
    )
    parser.add_argument(
        "--auto-submit",
        action="store_true",
        help="Automatically submit the build to the store after completion.",
    )
    parser.add_argument(
        "--non-interactive",
        action="store_true",
        help="Fail instead of prompting for login/credentials (uses EXPO_TOKEN if set).",
    )
    parser.add_argument(
        "--download",
        nargs="?",
        const=str(PROJECT_DIR / "dist"),
        default="",
        help="Download the built APK/artifact from expo.dev (default dir: mobileapp/dist).",
    )
    return parser.parse_args()


if __name__ == "__main__":
    try:
        raise SystemExit(build_and_upload(parse_args()))
    except Exception as exc:
        print(f"\nERROR: {exc}", file=sys.stderr)
        raise SystemExit(1)
