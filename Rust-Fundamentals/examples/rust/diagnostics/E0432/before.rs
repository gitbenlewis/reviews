mod records {
    pub fn rows() -> usize { 2 }
}

use records::count;

fn main() {
    println!("{}", count());
}
