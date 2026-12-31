mod records {
    pub fn rows() -> usize { 2 }
}

use records::rows as count;

fn main() {
    println!("{}", count());
}
