#![cfg(test)]

use super::*;
use soroban_sdk::{Env, Address, String};
use soroban_sdk::testutils::Address as _;
use soroban_sdk::testutils::Ledger;

#[test]
fn test_register_and_get_lot() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let lot_id = client.register_lot(
        &owner,
        &String::from_str(&env, "Downtown Garage"),
        &String::from_str(&env, "123 Main St"),
        &100i128,
        &10u32,
    );

    assert_eq!(lot_id, 1);

    let lot = client.get_lot(&lot_id);
    assert_eq!(lot.name, String::from_str(&env, "Downtown Garage"));
    assert_eq!(lot.location, String::from_str(&env, "123 Main St"));
    assert_eq!(lot.hourly_rate, 100i128);
    assert_eq!(lot.total_spots, 10);
    assert_eq!(lot.available_spots, 10);
    assert_eq!(lot.owner, owner);
}

#[test]
fn test_get_all_lots() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner1 = Address::generate(&env);
    let owner2 = Address::generate(&env);

    client.register_lot(&owner1, &String::from_str(&env, "Lot A"), &String::from_str(&env, "Addr A"), &50i128, &5u32);
    client.register_lot(&owner2, &String::from_str(&env, "Lot B"), &String::from_str(&env, "Addr B"), &75i128, &3u32);

    let lots = client.get_all_lots();
    assert_eq!(lots.len(), 2);
    assert_eq!(lots.get(0).unwrap().name, String::from_str(&env, "Lot A"));
    assert_eq!(lots.get(1).unwrap().name, String::from_str(&env, "Lot B"));
}

#[test]
fn test_reserve_spot() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Central Parking"), &String::from_str(&env, "456 Oak Ave"), &200i128, &5u32);

    env.ledger().set_timestamp(1_000_000);

    let reservation = client.reserve_spot(&user, &lot_id, &1u32, &7200u64);
    assert_eq!(reservation.spot_number, 1);
    assert_eq!(reservation.start_time, 1_000_000);
    assert_eq!(reservation.end_time, 1_007_200);
    assert!(!reservation.checked_in);
    assert_eq!(reservation.user, user);
    assert_eq!(reservation.lot_id, lot_id);

    // Spot should now be reserved
    let spot = client.get_spot(&lot_id, &1u32);
    assert_eq!(spot.status, 1);

    // Lot available spots decreased
    let lot = client.get_lot(&lot_id);
    assert_eq!(lot.available_spots, 4);
}

#[test]
#[should_panic(expected = "spot not available")]
fn test_reserve_already_reserved_spot() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user1 = Address::generate(&env);
    let user2 = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Lot"), &String::from_str(&env, "Addr"), &100i128, &3u32);
    env.ledger().set_timestamp(1_000_000);

    client.reserve_spot(&user1, &lot_id, &1u32, &3600u64);
    client.reserve_spot(&user2, &lot_id, &1u32, &3600u64); // should panic
}

#[test]
fn test_check_in_and_out() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Test Lot"), &String::from_str(&env, "Addr"), &150i128, &4u32);

    env.ledger().set_timestamp(1_000_000);
    client.reserve_spot(&user, &lot_id, &2u32, &7200u64);

    // Check in
    client.check_in(&user, &lot_id, &2u32);
    let spot = client.get_spot(&lot_id, &2u32);
    assert_eq!(spot.status, 2);

    // Move time forward 2 hours
    env.ledger().set_timestamp(1_000_000 + 2 * 3600);

    // Check out
    client.check_out(&user, &lot_id, &2u32);
    let spot = client.get_spot(&lot_id, &2u32);
    assert_eq!(spot.status, 0); // available again

    // Lot available spots restored
    let lot = client.get_lot(&lot_id);
    assert_eq!(lot.available_spots, 4);

    // Check earnings: 2 hours * 150 = 300
    let earnings = client.get_owner_earnings(&lot_id, &owner);
    assert_eq!(earnings, 300);
}

#[test]
#[should_panic(expected = "not checked in")]
fn test_check_out_without_check_in() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Lot"), &String::from_str(&env, "Addr"), &100i128, &3u32);
    env.ledger().set_timestamp(1_000_000);

    client.reserve_spot(&user, &lot_id, &1u32, &3600u64);
    client.check_out(&user, &lot_id, &1u32); // should panic
}

#[test]
fn test_get_lot_spots() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Lot"), &String::from_str(&env, "Addr"), &100i128, &3u32);

    let spots = client.get_lot_spots(&lot_id);
    assert_eq!(spots.len(), 3);
    assert_eq!(spots.get(0).unwrap().status, 0);
    assert_eq!(spots.get(1).unwrap().status, 0);
    assert_eq!(spots.get(2).unwrap().status, 0);

    env.ledger().set_timestamp(1_000_000);
    client.reserve_spot(&user, &lot_id, &2u32, &3600u64);

    let spots = client.get_lot_spots(&lot_id);
    assert_eq!(spots.get(1).unwrap().status, 1); // spot 2 is reserved
}

#[test]
fn test_get_user_reservations() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Multi Spot"), &String::from_str(&env, "Addr"), &100i128, &5u32);

    env.ledger().set_timestamp(1_000_000);
    client.reserve_spot(&user, &lot_id, &1u32, &3600u64);
    client.reserve_spot(&user, &lot_id, &3u32, &7200u64);

    let reservations = client.get_user_reservations(&user);
    assert_eq!(reservations.len(), 2);
    assert_eq!(reservations.get(0).unwrap().spot_number, 1);
    assert_eq!(reservations.get(1).unwrap().spot_number, 3);

    // After check-out, it should be removed from active reservations
    env.ledger().set_timestamp(1_000_000 + 3600);
    client.check_in(&user, &lot_id, &1u32);
    client.check_out(&user, &lot_id, &1u32);

    let reservations = client.get_user_reservations(&user);
    assert_eq!(reservations.len(), 1);
}

#[test]
#[should_panic(expected = "no spots available")]
fn test_no_spots_available() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(ParkingManager, ());
    let client = ParkingManagerClient::new(&env, &contract_id);

    client.init();

    let owner = Address::generate(&env);
    let user1 = Address::generate(&env);

    let lot_id = client.register_lot(&owner, &String::from_str(&env, "Small Lot"), &String::from_str(&env, "Addr"), &100i128, &1u32);

    env.ledger().set_timestamp(1_000_000);
    client.reserve_spot(&user1, &lot_id, &1u32, &3600u64);

    // Try to reserve the only spot with a different user — should fail
    let user2 = Address::generate(&env);
    client.reserve_spot(&user2, &lot_id, &1u32, &3600u64);
}
