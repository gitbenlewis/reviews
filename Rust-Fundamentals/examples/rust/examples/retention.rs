//! Independently owned text and two different forms of shared state.
use std::{
    cell::RefCell,
    rc::Rc,
    sync::{Arc, Mutex},
    thread,
};

fn main() {
    let id: Box<str> = String::from("S01").into_boxed_str();
    let local = Rc::new(RefCell::new(id));
    let alias = Rc::clone(&local);
    let view = local.borrow();
    assert!(alias.try_borrow_mut().is_err());
    drop(view);
    assert!(alias.try_borrow_mut().is_ok());

    let shared = Arc::new(Mutex::new(0_u64));
    let worker = Arc::clone(&shared);
    let handle = thread::spawn(move || {
        *worker.lock().unwrap() += 750_000;
    });
    *shared.lock().unwrap() += 24_000_000;
    handle.join().unwrap();
    let total = *shared.lock().unwrap();
    assert_eq!(total, 24_750_000);
    println!("{} total={total}", local.borrow());
}
