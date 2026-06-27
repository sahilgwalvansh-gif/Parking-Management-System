"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CONTRACT_ADDRESS,
  connectWallet,
  getUserReservations,
  checkIn,
  checkOut,
  getLot,
} from "@/hooks/contract";
import { formatTimestamp, formatDuration, truncateAddress } from "@/lib/utils";

export default function MyReservations() {
  const [address, setAddress] = useState<string | null>(null);
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    connectWallet().then(setAddress);
  }, []);

  const fetchReservations = useCallback(async () => {
    if (!CONTRACT_ADDRESS || !address) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getUserReservations(address);
      const enriched = await Promise.all(
        (result as any[]).map(async (r: any) => {
          try {
            const lot = await getLot(Number(r.lot_id));
            return { ...r, lot_name: (lot as any).name };
          } catch {
            return { ...r, lot_name: `Lot #${r.lot_id}` };
          }
        })
      );
      setReservations(enriched);
    } catch (err: any) {
      setError(err.message || "Failed to fetch reservations");
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    if (CONTRACT_ADDRESS && address) fetchReservations();
  }, [CONTRACT_ADDRESS, address, fetchReservations]);

  const handleCheckIn = async (lotId: number, spotNum: number) => {
    if (!address) return;
    const key = `in-${lotId}-${spotNum}`;
    setActionLoading(key);
    try {
      await checkIn(address, address, lotId, spotNum);
      await fetchReservations();
    } catch (err: any) {
      alert(err.message || "Check-in failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = async (lotId: number, spotNum: number) => {
    if (!address) return;
    const key = `out-${lotId}-${spotNum}`;
    setActionLoading(key);
    try {
      await checkOut(address, address, lotId, spotNum);
      await fetchReservations();
    } catch (err: any) {
      alert(err.message || "Check-out failed");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">My Reservations</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {address ? truncateAddress(address) : "Connect wallet to view"}
          </p>
        </div>
        <button
          onClick={fetchReservations}
          disabled={loading}
          className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {!address ? (
        <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/30 px-6 py-12 text-center">
          <p className="text-zinc-400">Connect your Freighter wallet to view reservations.</p>
        </div>
      ) : reservations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/30 px-6 py-12 text-center">
          <p className="text-zinc-400">No reservations found.</p>
          <p className="mt-1 text-sm text-zinc-600">Reserve a spot from the dashboard to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reservations.map((r, idx) => (
            <div key={idx} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition-all hover:border-zinc-700">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-white">{r.lot_name || `Lot #${r.lot_id}`}</h3>
                  <p className="mt-1 text-sm text-zinc-400">
                    Spot #{r.spot_number}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-500">
                    <span>Start: {formatTimestamp(r.start_time)}</span>
                    <span>End: {formatTimestamp(r.end_time)}</span>
                    <span>Duration: {formatDuration(r.end_time - r.start_time)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {r.checked_in ? (
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                      Checked In
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400">
                      Reserved
                    </span>
                  )}
                  {!r.checked_in ? (
                    <button
                      onClick={() => handleCheckIn(r.lot_id, r.spot_number)}
                      disabled={actionLoading === `in-${r.lot_id}-${r.spot_number}`}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {actionLoading === `in-${r.lot_id}-${r.spot_number}` ? "..." : "Check In"}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleCheckOut(r.lot_id, r.spot_number)}
                      disabled={actionLoading === `out-${r.lot_id}-${r.spot_number}`}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500 disabled:opacity-50"
                    >
                      {actionLoading === `out-${r.lot_id}-${r.spot_number}` ? "..." : "Check Out"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
