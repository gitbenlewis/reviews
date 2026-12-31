"""Build the portable worked examples from an explicit source list."""

from io import BytesIO
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from .cases import CASES, FIXES
from .review import ROOT

FILES = [
    "README.md", "rust/Cargo.toml", "rust/Cargo.lock",
    "rust/src/lib.rs", "rust/src/size.rs", "rust/src/main.rs",
    "rust/tests/rows.rs", "rust/tests/summary.rs", "rust/tests/report.rs",
    *(f"rust/examples/{name}.rs" for name in (
        "file-reader", "size-formatter", "compare", "buffers", "ownership",
        "limits", "typed", "retention", "ordered")),
    *(f"rust/fixtures/{name}.tsv" for name in CASES if name != "damaged"),
    *(f"rust/diagnostics/{key}/{side}.rs" for key in FIXES for side in ("before", "after")),
]


def archive() -> bytes:
    stream = BytesIO()
    with ZipFile(stream, "w") as z:
        for name in sorted(FILES):
            item = ZipInfo(name, (2026, 12, 31, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            z.writestr(item, (ROOT / "examples" / name).read_bytes(),
                       compress_type=ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()
