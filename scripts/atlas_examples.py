"""Package reviewed teaching sources and embed the same code in standalone readers."""
import json
from pathlib import Path

NATIVE = (
    "python_rust.py", "rust/Cargo.toml", "rust/Cargo.lock", "rust/src/lib.rs",
    "rust/src/main.rs", "rust/bindings/Cargo.toml", "rust/bindings/pyproject.toml",
    "rust/bindings/src/lib.rs",
)


def files(root, prefix="", extra=()):
    return {prefix + name: (root / "examples" / name).read_bytes() for name in (*NATIVE, *extra)}


def project(root):
    directory = root / "examples"
    spec = json.loads((directory / "reader.json").read_text(encoding="utf-8"))
    names = ["python_rust.py", "rust/src/lib.rs", "rust/src/main.rs", "rust/bindings/src/lib.rs"]
    for identifier, *_ in spec["units"]:
        settings = {**spec, **spec.get("overrides", {}).get(identifier, {})}
        for lang in ("python", "r"):
            if settings.get(lang):
                names.append(settings[lang].replace("{id}", identifier))
    names.extend(spec.get("additional", ()))
    spec["source"] = {}
    for name in dict.fromkeys(names):
        base = root / "data" if name == "studies/verify_hca.py" else directory
        path = (base / name).resolve()
        if not path.is_relative_to(base.resolve()) or path.suffix not in {".py", ".R", ".rs"}:
            raise ValueError(f"Unexpected example source {name!r}")
        spec["source"][name] = path.read_text(encoding="utf-8")
    return spec


def script(root):
    payload = json.dumps(project(root), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    reader = Path(__file__).with_suffix(".js").read_text(encoding="utf-8")
    return reader.replace("/*EXAMPLE_DATA*/", payload)


def embed(html, root):
    code = "<script>" + script(root) + "</script>\n"
    if isinstance(html, bytes):
        return html.replace(b"</body>", code.encode("utf-8") + b"</body>")
    return html.replace("</body>", code + "</body>")
