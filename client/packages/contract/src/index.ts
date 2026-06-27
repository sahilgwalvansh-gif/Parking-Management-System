import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CBACT5ANYGJRHE4GMK3EAXHL27MRO75J2MB2RVBUCOLNENM7FDAPW7RL",
  }
} as const


export interface Lot {
  available_spots: u32;
  hourly_rate: i128;
  location: string;
  name: string;
  owner: string;
  total_spots: u32;
}


export interface Spot {
  lot_id: u32;
  spot_number: u32;
  status: u32;
}

export type DataKey = {tag: "Lot", values: readonly [u32]} | {tag: "LotsCount", values: void} | {tag: "Spot", values: readonly [u32, u32]} | {tag: "Reservation", values: readonly [string, u32, u32]} | {tag: "UserReservationKeys", values: readonly [string]} | {tag: "OwnerEarnings", values: readonly [u32, string]};


export interface Reservation {
  checked_in: boolean;
  end_time: u64;
  lot_id: u32;
  spot_number: u32;
  start_time: u64;
  user: string;
}

export interface Client {
  /**
   * Construct and simulate a init transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  init: (options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_lot transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_lot: ({lot_id}: {lot_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Lot>>

  /**
   * Construct and simulate a check_in transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  check_in: ({user, lot_id, spot_number}: {user: string, lot_id: u32, spot_number: u32}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_spot transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_spot: ({lot_id, spot_number}: {lot_id: u32, spot_number: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Spot>>

  /**
   * Construct and simulate a check_out transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  check_out: ({user, lot_id, spot_number}: {user: string, lot_id: u32, spot_number: u32}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_all_lots transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_all_lots: (options?: MethodOptions) => Promise<AssembledTransaction<Array<Lot>>>

  /**
   * Construct and simulate a register_lot transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  register_lot: ({owner, name, location, hourly_rate, total_spots}: {owner: string, name: string, location: string, hourly_rate: i128, total_spots: u32}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a reserve_spot transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  reserve_spot: ({user, lot_id, spot_number, duration_seconds}: {user: string, lot_id: u32, spot_number: u32, duration_seconds: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Reservation>>

  /**
   * Construct and simulate a get_lot_spots transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_lot_spots: ({lot_id}: {lot_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Array<Spot>>>

  /**
   * Construct and simulate a get_owner_earnings transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_owner_earnings: ({lot_id, owner}: {lot_id: u32, owner: string}, options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a get_user_reservations transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_user_reservations: ({user}: {user: string}, options?: MethodOptions) => Promise<AssembledTransaction<Array<Reservation>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAAA0xvdAAAAAAGAAAAAAAAAA9hdmFpbGFibGVfc3BvdHMAAAAABAAAAAAAAAALaG91cmx5X3JhdGUAAAAACwAAAAAAAAAIbG9jYXRpb24AAAAQAAAAAAAAAARuYW1lAAAAEAAAAAAAAAAFb3duZXIAAAAAAAATAAAAAAAAAAt0b3RhbF9zcG90cwAAAAAE",
        "AAAAAQAAAAAAAAAAAAAABFNwb3QAAAADAAAAAAAAAAZsb3RfaWQAAAAAAAQAAAAAAAAAC3Nwb3RfbnVtYmVyAAAAAAQAAAAAAAAABnN0YXR1cwAAAAAABA==",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABgAAAAEAAAAAAAAAA0xvdAAAAAABAAAABAAAAAAAAAAAAAAACUxvdHNDb3VudAAAAAAAAAEAAAAAAAAABFNwb3QAAAACAAAABAAAAAQAAAABAAAAAAAAAAtSZXNlcnZhdGlvbgAAAAADAAAAEwAAAAQAAAAEAAAAAQAAAAAAAAATVXNlclJlc2VydmF0aW9uS2V5cwAAAAABAAAAEwAAAAEAAAAAAAAADU93bmVyRWFybmluZ3MAAAAAAAACAAAABAAAABM=",
        "AAAAAQAAAAAAAAAAAAAAC1Jlc2VydmF0aW9uAAAAAAYAAAAAAAAACmNoZWNrZWRfaW4AAAAAAAEAAAAAAAAACGVuZF90aW1lAAAABgAAAAAAAAAGbG90X2lkAAAAAAAEAAAAAAAAAAtzcG90X251bWJlcgAAAAAEAAAAAAAAAApzdGFydF90aW1lAAAAAAAGAAAAAAAAAAR1c2VyAAAAEw==",
        "AAAAAAAAAAAAAAAEaW5pdAAAAAAAAAAA",
        "AAAAAAAAAAAAAAAHZ2V0X2xvdAAAAAABAAAAAAAAAAZsb3RfaWQAAAAAAAQAAAABAAAH0AAAAANMb3QA",
        "AAAAAAAAAAAAAAAIY2hlY2tfaW4AAAADAAAAAAAAAAR1c2VyAAAAEwAAAAAAAAAGbG90X2lkAAAAAAAEAAAAAAAAAAtzcG90X251bWJlcgAAAAAEAAAAAA==",
        "AAAAAAAAAAAAAAAIZ2V0X3Nwb3QAAAACAAAAAAAAAAZsb3RfaWQAAAAAAAQAAAAAAAAAC3Nwb3RfbnVtYmVyAAAAAAQAAAABAAAH0AAAAARTcG90",
        "AAAAAAAAAAAAAAAJY2hlY2tfb3V0AAAAAAAAAwAAAAAAAAAEdXNlcgAAABMAAAAAAAAABmxvdF9pZAAAAAAABAAAAAAAAAALc3BvdF9udW1iZXIAAAAABAAAAAA=",
        "AAAAAAAAAAAAAAAMZ2V0X2FsbF9sb3RzAAAAAAAAAAEAAAPqAAAH0AAAAANMb3QA",
        "AAAAAAAAAAAAAAAMcmVnaXN0ZXJfbG90AAAABQAAAAAAAAAFb3duZXIAAAAAAAATAAAAAAAAAARuYW1lAAAAEAAAAAAAAAAIbG9jYXRpb24AAAAQAAAAAAAAAAtob3VybHlfcmF0ZQAAAAALAAAAAAAAAAt0b3RhbF9zcG90cwAAAAAEAAAAAQAAAAQ=",
        "AAAAAAAAAAAAAAAMcmVzZXJ2ZV9zcG90AAAABAAAAAAAAAAEdXNlcgAAABMAAAAAAAAABmxvdF9pZAAAAAAABAAAAAAAAAALc3BvdF9udW1iZXIAAAAABAAAAAAAAAAQZHVyYXRpb25fc2Vjb25kcwAAAAYAAAABAAAH0AAAAAtSZXNlcnZhdGlvbgA=",
        "AAAAAAAAAAAAAAANZ2V0X2xvdF9zcG90cwAAAAAAAAEAAAAAAAAABmxvdF9pZAAAAAAABAAAAAEAAAPqAAAH0AAAAARTcG90",
        "AAAAAAAAAAAAAAASZ2V0X293bmVyX2Vhcm5pbmdzAAAAAAACAAAAAAAAAAZsb3RfaWQAAAAAAAQAAAAAAAAABW93bmVyAAAAAAAAEwAAAAEAAAAL",
        "AAAAAAAAAAAAAAAVZ2V0X3VzZXJfcmVzZXJ2YXRpb25zAAAAAAAAAQAAAAAAAAAEdXNlcgAAABMAAAABAAAD6gAAB9AAAAALUmVzZXJ2YXRpb24A" ]),
      options
    )
  }
  public readonly fromJSON = {
    init: this.txFromJSON<null>,
        get_lot: this.txFromJSON<Lot>,
        check_in: this.txFromJSON<null>,
        get_spot: this.txFromJSON<Spot>,
        check_out: this.txFromJSON<null>,
        get_all_lots: this.txFromJSON<Array<Lot>>,
        register_lot: this.txFromJSON<u32>,
        reserve_spot: this.txFromJSON<Reservation>,
        get_lot_spots: this.txFromJSON<Array<Spot>>,
        get_owner_earnings: this.txFromJSON<i128>,
        get_user_reservations: this.txFromJSON<Array<Reservation>>
  }
}