"""Writing into the site the way the repo keeps its files: formatted by Prettier with its defaults (npx comes with
Node). Used by the tools that write JSON the site reads (sounds.py, moves.py, rig_onto.py, fetch_models.py,
beatmap.py), so regenerating a file doesn't undo its formatting.
    write_json(path, data)   the JSON written, then formatted
    prettier(path)           a file formatted in place"""
import json
import shutil
import subprocess


def prettier(path):
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if not npx:
        print(f"prettier: npx not found; format it by hand: npx prettier --write {path}")
        return
    subprocess.run([npx, "prettier", "--write", "--log-level", "warn", path], check=True)


def write_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)
    prettier(path)
