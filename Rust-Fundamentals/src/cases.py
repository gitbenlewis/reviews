"""Interpretation attached to native observations and compiler fixtures."""

from pathlib import Path
import json

RESULTS = json.loads(Path(__file__).with_name("results.json").read_text())
CASES = {
    "damaged": ("Invalid UTF-8", "The first row is valid. The next line starts with byte 0xFF. The lossy loop treats the failed read as the end of input and returns only the first row."),
    "samples": ("Complete file", "Both rows decode. The second adds 750,000 bytes even though its display rounds down to zero whole megabytes."),
    "blank": ("Unknown unit", "Line 2 is blank. Line 3 decodes successfully, then fails unit validation. Both paths report the same error and stop before line 4."),
    "range": ("Invalid amount", "The input exceeds the maximum u64 value by one. Conversion to bytes never starts."),
    "convert": ("Unit overflow", "The amount fits in u64. Multiplying it by 1,000 would exceed the largest byte count by 385."),
    "total": ("Total overflow", "Each row fits separately. One more byte would take the running total past u64::MAX. The report emits no subtotal."),
    "repeated": ("Repeated ID", "The same ID contributes two records. The blank advances the physical position without changing the total."),
    "rounded": ("Rounding loss", "Both rows display as zero whole megabytes. Their sum is 1,500,000 bytes, or one whole megabyte with 500,000 bytes left over."),
    "zero": ("Zero bytes", "Zero bytes is a valid size. A zero-byte record changes the row count, while a blank line does not."),
}

FIXES = {
    "E0502": ("Conflicting borrows", "The print still needs the slice when clear requests exclusive access.", "Read the slice first. The borrow can end before clear.", "S01"),
    "E0382": ("Use after move", "Assigning the string moves its owner into label.", "Borrow the ID because both names only read the text.", "S01 / S01"),
    "E0594": ("Shared reference write", "The function receives shared access even if its caller passed a mutable reference.", "Request exclusive access in the function signature.", "8"),
    "E0384": ("Immutable binding", "The update reassigns count after initialization.", "Permit this binding to change with mut.", "1"),
    "E0308": ("Unexpected unit value", "The semicolon discards the product. The block evaluates to ().", "Return the product as the final expression. This example uses saturating multiplication, a different policy from the byte parser.", "750000"),
    "E0004": ("Incomplete match", "The Kb variant lacks an arm.", "Give Kb its decimal factor. An explicit case preserves exhaustiveness checks for future variants.", "1 1000"),
    "E0603": ("Private item", "The parent cannot call a private child function.", "Use pub(super) to grant the parent access without exporting the function outside the crate.", "1000"),
    "E0432": ("Unresolved import", "The module exports rows. There is no item named count.", "Import rows under the local name count.", "2"),
    "edition": ("Implicit borrowing", "Rust 2021 accepts ref here. Rust 2024 rejects the redundant modifier after implicit borrowing.", "Let the pattern infer &String. The type assertion passes in both editions.", "S01"),
}
