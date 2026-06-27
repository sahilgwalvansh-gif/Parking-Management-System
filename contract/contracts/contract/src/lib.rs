#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, String, Vec};

#[contracttype]
pub enum DataKey {
    Lot(u32),
    LotsCount,
    Spot(u32, u32),
    Reservation(Address, u32, u32),
    UserReservationKeys(Address),
    OwnerEarnings(u32, Address),
}

#[contracttype]
#[derive(Clone)]
pub struct Lot {
    pub owner: Address,
    pub name: String,
    pub location: String,
    pub hourly_rate: i128,
    pub total_spots: u32,
    pub available_spots: u32,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct Spot {
    pub lot_id: u32,
    pub spot_number: u32,
    pub status: u32,
}

#[contracttype]
#[derive(Clone)]
pub struct Reservation {
    pub user: Address,
    pub lot_id: u32,
    pub spot_number: u32,
    pub start_time: u64,
    pub end_time: u64,
    pub checked_in: bool,
}

#[contract]
pub struct ParkingManager;

#[contractimpl]
impl ParkingManager {
    pub fn init(env: Env) {
        assert!(!env.storage().instance().has(&symbol_short!("init")), "already initialized");
        env.storage().instance().set(&symbol_short!("init"), &true);
        env.storage().instance().set(&DataKey::LotsCount, &0u32);
    }

    pub fn register_lot(
        env: Env,
        owner: Address,
        name: String,
        location: String,
        hourly_rate: i128,
        total_spots: u32,
    ) -> u32 {
        owner.require_auth();
        let mut count: u32 = env.storage().instance().get(&DataKey::LotsCount).unwrap_or(0);
        count += 1;

        let lot = Lot {
            owner: owner.clone(),
            name,
            location,
            hourly_rate,
            total_spots,
            available_spots: total_spots,
        };

        env.storage().instance().set(&DataKey::Lot(count), &lot);
        env.storage().instance().set(&DataKey::LotsCount, &count);

        for i in 1..=total_spots {
            let spot = Spot { lot_id: count, spot_number: i, status: 0 };
            env.storage().instance().set(&DataKey::Spot(count, i), &spot);
        }

        env.storage().instance().set(&DataKey::OwnerEarnings(count, owner), &0i128);
        count
    }

    pub fn get_lot(env: Env, lot_id: u32) -> Lot {
        env.storage().instance().get(&DataKey::Lot(lot_id)).expect("lot not found")
    }

    pub fn get_all_lots(env: Env) -> Vec<Lot> {
        let count: u32 = env.storage().instance().get(&DataKey::LotsCount).unwrap_or(0);
        let mut lots = Vec::new(&env);
        for i in 1..=count {
            if let Some(lot) = env.storage().instance().get::<_, Lot>(&DataKey::Lot(i)) {
                lots.push_back(lot);
            }
        }
        lots
    }

    pub fn get_lot_spots(env: Env, lot_id: u32) -> Vec<Spot> {
        let lot = Self::get_lot(env.clone(), lot_id);
        let mut spots = Vec::new(&env);
        for i in 1..=lot.total_spots {
            if let Some(spot) = env.storage().instance().get::<_, Spot>(&DataKey::Spot(lot_id, i)) {
                spots.push_back(spot);
            }
        }
        spots
    }

    pub fn reserve_spot(env: Env, user: Address, lot_id: u32, spot_number: u32, duration_seconds: u64) -> Reservation {
        user.require_auth();

        let mut lot: Lot = env.storage().instance().get(&DataKey::Lot(lot_id)).expect("lot not found");
        assert!(lot.available_spots > 0, "no spots available");
        assert!(spot_number >= 1 && spot_number <= lot.total_spots, "invalid spot");

        let mut spot: Spot = env.storage().instance().get(&DataKey::Spot(lot_id, spot_number)).expect("spot not found");
        assert!(spot.status == 0, "spot not available");

        let now = env.ledger().timestamp();
        let reservation = Reservation {
            user: user.clone(),
            lot_id,
            spot_number,
            start_time: now,
            end_time: now + duration_seconds,
            checked_in: false,
        };

        spot.status = 1;
        lot.available_spots -= 1;

        env.storage().instance().set(&DataKey::Spot(lot_id, spot_number), &spot);
        env.storage().instance().set(&DataKey::Lot(lot_id), &lot);
        env.storage().instance().set(&DataKey::Reservation(user.clone(), lot_id, spot_number), &reservation);

        let mut keys: Vec<(u32, u32)> = env.storage().instance()
            .get(&DataKey::UserReservationKeys(user.clone()))
            .unwrap_or(Vec::new(&env));
        keys.push_back((lot_id, spot_number));
        env.storage().instance().set(&DataKey::UserReservationKeys(user), &keys);

        reservation
    }

    pub fn check_in(env: Env, user: Address, lot_id: u32, spot_number: u32) {
        user.require_auth();
        let mut reservation: Reservation = env.storage().instance()
            .get(&DataKey::Reservation(user.clone(), lot_id, spot_number))
            .expect("no reservation");
        assert!(!reservation.checked_in, "already checked in");
        assert!(env.ledger().timestamp() <= reservation.end_time, "reservation expired");

        reservation.checked_in = true;
        let mut spot: Spot = env.storage().instance().get(&DataKey::Spot(lot_id, spot_number)).expect("spot not found");
        spot.status = 2;

        env.storage().instance().set(&DataKey::Spot(lot_id, spot_number), &spot);
        env.storage().instance().set(&DataKey::Reservation(user.clone(), lot_id, spot_number), &reservation);
    }

    pub fn check_out(env: Env, user: Address, lot_id: u32, spot_number: u32) {
        user.require_auth();
        let reservation: Reservation = env.storage().instance()
            .get(&DataKey::Reservation(user.clone(), lot_id, spot_number))
            .expect("no reservation");
        assert!(reservation.checked_in, "not checked in");

        let mut lot: Lot = env.storage().instance().get(&DataKey::Lot(lot_id)).expect("lot not found");
        let mut spot: Spot = env.storage().instance().get(&DataKey::Spot(lot_id, spot_number)).expect("spot not found");

        spot.status = 0;
        lot.available_spots += 1;

        let duration = env.ledger().timestamp() - reservation.start_time;
        let hours = if duration % 3600 == 0 { duration / 3600 } else { (duration / 3600) + 1 };
        let amount = (hours as i128) * lot.hourly_rate;

        let mut earnings: i128 = env.storage().instance()
            .get(&DataKey::OwnerEarnings(lot_id, lot.owner.clone()))
            .unwrap_or(0);
        earnings += amount;

        env.storage().instance().set(&DataKey::Spot(lot_id, spot_number), &spot);
        env.storage().instance().set(&DataKey::Lot(lot_id), &lot);
        env.storage().instance().set(&DataKey::OwnerEarnings(lot_id, lot.owner), &earnings);
        env.storage().instance().remove(&DataKey::Reservation(user.clone(), lot_id, spot_number));
    }

    pub fn get_spot(env: Env, lot_id: u32, spot_number: u32) -> Spot {
        env.storage().instance().get(&DataKey::Spot(lot_id, spot_number)).expect("spot not found")
    }

    pub fn get_user_reservations(env: Env, user: Address) -> Vec<Reservation> {
        let keys: Vec<(u32, u32)> = env.storage().instance()
            .get(&DataKey::UserReservationKeys(user.clone()))
            .unwrap_or(Vec::new(&env));
        let mut reservations = Vec::new(&env);
        for item in keys.iter() {
            let lid = item.0;
            let snum = item.1;
            if let Some(res) = env.storage().instance()
                .get::<_, Reservation>(&DataKey::Reservation(user.clone(), lid, snum))
            {
                reservations.push_back(res);
            }
        }
        reservations
    }

    pub fn get_owner_earnings(env: Env, lot_id: u32, owner: Address) -> i128 {
        env.storage().instance().get(&DataKey::OwnerEarnings(lot_id, owner)).unwrap_or(0)
    }
}

mod test;
