fn main() {
    let mut line = String::from("S01\t24 mb");
    let id = &line[..3];
    println!("{id}");
    line.clear();
}
