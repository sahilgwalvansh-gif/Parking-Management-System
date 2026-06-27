"use client";

import {
  rpc,
  TransactionBuilder,
  BASE_FEE,
  Operation,
  Asset,
  nativeToScVal,
  scValToNative,
} from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import {
  isConnected,
  getAddress,
  signTransaction,
} from "@stellar/freighter-api";
import { Client, networks } from "contract";

// ─── Configuration ──────────────────────────────────────────────────────────
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const NETWORK_PASSPHRASE = networks.testnet.networkPassphrase;
export const CONTRACT_ADDRESS = networks.testnet.contractId;

export function setContractAddress(_addr: string) {
  // Contract address is fixed from generated bindings
}

// ─── Soroban helpers ────────────────────────────────────────────────────────

const server = new rpc.Server(RPC_URL, { allowHttp: false });

// ─── Generated Typed Client ─────────────────────────────────────────────────

let _client: Client | null = null;

function getClient(): Client {
  if (!_client) {
    _client = new Client({
      contractId: CONTRACT_ADDRESS,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
    });
  }
  return _client;
}

// ─── Wallet helpers ─────────────────────────────────────────────────────────

export async function connectWallet(): Promise<string | null> {
  const { isConnected: connected } = await isConnected();
  if (!connected) return null;
  const result = await getAddress();
  if (result.error) return null;
  return result.address;
}

export async function ensureWalletConnected(): Promise<string> {
  const addr = await connectWallet();
  if (!addr) throw new Error("Please connect Freighter wallet");
  return addr;
}

export async function getAccount(address: string) {
  try {
    return await server.getAccount(address);
  } catch {
    return null;
  }
}

// ─── Contract method wrappers (using generated bindings) ────────────────────

export async function init(user: string) {
  const client = getClient();
  const tx = await client.init();
  return signAndSend(tx, user);
}

export async function registerLot(
  caller: string,
  owner: string,
  name: string,
  location: string,
  hourlyRate: number,
  totalSpots: number
) {
  const client = getClient();
  const tx = await client.register_lot({
    owner,
    name,
    location,
    hourly_rate: BigInt(hourlyRate),
    total_spots: totalSpots,
  });
  return signAndSend(tx, caller);
}

export async function getLot(lotId: number) {
  const client = getClient();
  const tx = await client.get_lot({ lot_id: lotId });
  return tx.result;
}

export async function getAllLots() {
  const client = getClient();
  const tx = await client.get_all_lots();
  return tx.result;
}

export async function getLotSpots(lotId: number) {
  const client = getClient();
  const tx = await client.get_lot_spots({ lot_id: lotId });
  return tx.result;
}

export async function getSpot(lotId: number, spotNumber: number) {
  const client = getClient();
  const tx = await client.get_spot({
    lot_id: lotId,
    spot_number: spotNumber,
  });
  return tx.result;
}

export async function reserveSpot(
  caller: string,
  user: string,
  lotId: number,
  spotNumber: number,
  durationSeconds: number
) {
  const client = getClient();
  const tx = await client.reserve_spot({
    user,
    lot_id: lotId,
    spot_number: spotNumber,
    duration_seconds: BigInt(durationSeconds),
  });
  return signAndSend(tx, caller);
}

export async function checkIn(
  caller: string,
  user: string,
  lotId: number,
  spotNumber: number
) {
  const client = getClient();
  const tx = await client.check_in({
    user,
    lot_id: lotId,
    spot_number: spotNumber,
  });
  return signAndSend(tx, caller);
}

export async function checkOut(
  caller: string,
  user: string,
  lotId: number,
  spotNumber: number
) {
  const client = getClient();
  const tx = await client.check_out({
    user,
    lot_id: lotId,
    spot_number: spotNumber,
  });
  return signAndSend(tx, caller);
}

export async function getUserReservations(user: string) {
  const client = getClient();
  const tx = await client.get_user_reservations({ user });
  return tx.result;
}

export async function getOwnerEarnings(lotId: number, owner: string) {
  const client = getClient();
  const tx = await client.get_owner_earnings({
    lot_id: lotId,
    owner,
  });
  return Number(tx.result);
}

// ─── Sign & Send helper ─────────────────────────────────────────────────────

async function signAndSend(
  assembled: any,
  user: string
): Promise<any> {
  // Build the transaction for signing
  const builtTx = assembled.toXDR
    ? assembled
    : assembled;

  // Get the transaction XDR
  let txXdr: string;
  if (typeof builtTx.toXDR === "function") {
    txXdr = builtTx.toXDR();
  } else {
    txXdr = builtTx.envelope?.toXDR
      ? builtTx.envelope.toXDR("base64")
      : String(builtTx);
  }

  const { signedTxXdr } = await signTransaction(txXdr, {
    networkPassphrase: NETWORK_PASSPHRASE,
    address: user,
  });

  const signedTx = TransactionBuilder.fromXDR(
    signedTxXdr,
    NETWORK_PASSPHRASE
  );

  const sendResult = await server.sendTransaction(signedTx);

  if (sendResult.status === "ERROR") {
    throw new Error("Transaction failed");
  }

  if (sendResult.status === "PENDING") {
    let result = await server.getTransaction(sendResult.hash);
    while (result.status === rpc.Api.GetTransactionStatus.NOT_FOUND) {
      await new Promise((r) => setTimeout(r, 1000));
      result = await server.getTransaction(sendResult.hash);
    }
    if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return result.returnValue
        ? scValToNative(result.returnValue)
        : null;
    }
    throw new Error("Transaction failed on chain");
  }

  throw new Error("Unexpected transaction status");
}

// ─── XLM Payment helpers ────────────────────────────────────────────────────

export function calcXlmCost(hourlyRateStroops: number, hours: number): string {
  const totalStroops = BigInt(hourlyRateStroops) * BigInt(Math.ceil(hours));
  return (Number(totalStroops) / 10_000_000).toFixed(7);
}

export async function getXlmBalance(address: string): Promise<number> {
  try {
    const res = await fetch(
      `https://horizon-testnet.stellar.org/accounts/${address}`
    );
    if (!res.ok) return 0;
    const data = await res.json();
    const nativeBalance = data.balances?.find(
      (b: any) => b.asset_type === "native"
    );
    return nativeBalance ? parseFloat(nativeBalance.balance) : 0;
  } catch {
    return 0;
  }
}

export async function sendXlmPayment(
  from: string,
  to: string,
  amountXlm: string
): Promise<string> {
  const account = await getAccount(from);
  if (!account) throw new Error("Sender account not funded on testnet");

  const amountStroops = Math.round(parseFloat(amountXlm) * 10_000_000);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.payment({
        destination: to,
        asset: Asset.native(),
        amount: amountStroops.toString(),
      })
    )
    .setTimeout(30)
    .build();

  const txXdr = tx.toXDR();
  const { signedTxXdr } = await signTransaction(txXdr, {
    networkPassphrase: NETWORK_PASSPHRASE,
    address: from,
  });

  const signedTx = TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE);
  const sendResult = await server.sendTransaction(signedTx);

  if (sendResult.status === "ERROR") {
    throw new Error("Payment failed");
  }

  if (sendResult.status === "PENDING") {
    let result = await server.getTransaction(sendResult.hash);
    while (result.status === rpc.Api.GetTransactionStatus.NOT_FOUND) {
      await new Promise((r) => setTimeout(r, 1000));
      result = await server.getTransaction(sendResult.hash);
    }
    if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return sendResult.hash;
    }
    throw new Error("Payment tx failed");
  }

  throw new Error("Unexpected send status");
}
