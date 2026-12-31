//! Ownership and closure behavior independent of the manifest parser.
fn take_sizes(mut first: Vec<u64>, more: Vec<u64>) -> Vec<u64> {
    first.extend(more);
    first
}

fn append_sizes(first: &mut Vec<u64>, more: &mut Vec<u64>) {
    first.append(more);
}

fn lengths() {
    let id = String::from("S01");
    let len = move || id.len();
    assert_eq!((len(), len()), (3, 3));

    let id = String::from("S02");
    let take = move || id;
    assert_eq!(take(), "S02");
}

fn main() {
    let amount = "24";
    let amount: u64 = amount.parse().unwrap();
    let mut sizes = take_sizes(vec![amount], vec![7]);
    let mut batch = vec![4];
    append_sizes(&mut sizes, &mut batch);
    assert!(batch.is_empty());
    let before: u64 = sizes.iter().sum();
    for size in &mut sizes {
        *size *= 1_000;
    }
    let after: u64 = sizes.into_iter().sum();
    assert_eq!((before, after), (35, 35_000));
    lengths();
    println!("kilobytes={before} bytes={after}");
}
