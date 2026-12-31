fn scale(n: u64) -> u64 {
    n.saturating_mul(1_000);
}

fn main() {
    println!("{}", scale(750));
}
