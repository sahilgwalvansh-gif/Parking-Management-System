# Parking Manager — Soroban + Next.js dApp

A decentralized parking lot management application built on the **Stellar Soroban** smart contract platform. Lot owners can register parking lots with hourly rates, users can browse lots, reserve spots, check in, check out, and pay in XLM — all on-chain with no intermediaries.

## Architecture

```
project/
├── contract/                         # Soroban Rust smart contract
│   ├── Cargo.toml                    # Workspace root
│   └── contracts/contract/
│       ├── Cargo.toml
│       └── src/
│           ├── lib.rs                # ParkingManager contract
│           └── test.rs               # Tests (10 passing tests)
└── client/                           # Next.js frontend
    ├── src/
    │   ├── app/                      # App router pages
    │   ├── components/               # React UI components
    │   ├── hooks/                    # Contract interaction hooks
    │   └── lib/                      # Utilities
    └── packages/contract/            # Auto-generated TS bindings
```

## Smart Contract

The **ParkingManager** contract provides on-chain parking lot management. Key concepts:

### Storage Model

| Key | Value | Description |
|---|---|---|
| `Lot(u32)` | `Lot` struct | Parking lot metadata |
| `Spot(u32, u32)` | `Spot` struct | Individual spot status per lot |
| `Reservation(Address, u32, u32)` | `Reservation` struct | Active reservation |
| `UserReservationKeys(Address)` | `Vec<(u32, u32)>` | Reservation index per user |
| `OwnerEarnings(u32, Address)` | `i128` | Accumulated earnings per lot/owner |

### Contract Methods

| Method | Auth | Description |
|---|---|---|
| `init` | — | Initialize contract (sets lots count to 0) |
| `register_lot` | `owner` | Create a new parking lot with N spots |
| `get_lot` | — | Get lot details by ID |
| `get_all_lots` | — | List all registered lots |
| `get_lot_spots` | — | List all spots in a lot |
| `get_spot` | — | Get spot status |
| `reserve_spot` | `user` | Reserve a spot for a duration (seconds) |
| `check_in` | `user` | Mark arrival at a reserved spot |
| `check_out` | `user` | Check out, calculate cost, update earnings |
| `get_user_reservations` | — | Get active reservations for a user |
| `get_owner_earnings` | — | Get accumulated earnings for a lot owner |

### Data Types

```rust
struct Lot {
    owner: Address,
    name: String,
    location: String,
    hourly_rate: i128,   // in stroops (1 XLM = 10_000_000 stroops)
    total_spots: u32,
    available_spots: u32,
}

struct Spot { lot_id: u32, spot_number: u32, status: u32 }
// status: 0 = available, 1 = reserved, 2 = occupied

struct Reservation {
    user: Address,
    lot_id: u32,
    spot_number: u32,
    start_time: u64,    // ledger timestamp
    end_time: u64,
    checked_in: bool,
}
```

### Pricing

Check-out calculates cost as `ceil(duration_seconds / 3600) * hourly_rate`, charging by the hour (partial hour rounds up).

## Getting Started

### Prerequisites

- Rust toolchain with `wasm32v1-none` target
- Stellar CLI (`stellar`)
- Node.js / Bun
- Freighter wallet browser extension

### Contract

```bash
cd contract

# Build
stellar contract build

# Test (10 tests should pass)
cargo test

# Deploy to testnet
stellar keys generate dev --network testnet --fund
stellar contract deploy \
  --wasm target/wasm32v1-none/release/contract.wasm \
  --source-account dev --network testnet
```

### Client

The contract address is configured through auto-generated TypeScript bindings in `client/packages/contract/`. After deploying, regenerate:

```bash
cd client
stellar contract bindings typescript \
  --network testnet \
  --contract-id <DEPLOYED_ADDRESS> \
  --output-dir packages/contract
bun install
bun run dev
```

## Tech Stack

- **Smart Contract**: Rust, Soroban SDK v25
- **Frontend**: Next.js 16, React 19, TypeScript
- **Blockchain**: Stellar Testnet
- **Wallet**: Freighter
- **RPC**: Soroban RPC (testnet)
