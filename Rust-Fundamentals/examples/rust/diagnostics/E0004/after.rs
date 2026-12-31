enum Unit { B, Kb }

fn factor(unit: Unit) -> u64 {
    match unit {
        Unit::B => 1,
        Unit::Kb => 1_000,
    }
}

fn main() {
    println!("{} {}", factor(Unit::B), factor(Unit::Kb));
}
