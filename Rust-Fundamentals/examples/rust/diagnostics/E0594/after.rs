fn increment(count: &mut u64) {
    *count += 1;
}

fn main() {
    let mut n = 7;
    increment(&mut n);
    println!("{n}");
}
