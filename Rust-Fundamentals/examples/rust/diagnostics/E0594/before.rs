fn increment(count: &u64) {
    *count += 1;
}

fn main() {
    let mut n = 7;
    increment(&mut n);
    println!("{n}");
}
