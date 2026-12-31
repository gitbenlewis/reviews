fn main() {
    let fields = [String::from("S01")];
    let [id] = &fields;
    let _: &String = id;
    println!("{id}");
}
