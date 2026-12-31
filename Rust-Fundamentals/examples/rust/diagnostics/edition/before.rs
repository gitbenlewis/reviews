fn main() {
    let fields = [String::from("S01")];
    let [ref id] = &fields;
    let _: &String = id;
    println!("{id}");
}
