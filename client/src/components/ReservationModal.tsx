"use client";

import { useState } from "react";
import { calcXlmCost, reserveSpot } from "@/hooks/contract";
import { stroopsToXlm, formatDuration } from "@/lib/utils";

type Spot = {
  lot_id: number;
  spot_number: number;
  status: number;
};

type Lot = {
  id: number;
  owner: string;
  name: string;
  location: string;
  hourly_rate: number;
  total_spots: number;
  available_spots: number;
};

type Props = {
  lot: Lot;
  spot: Spot;
  userAddress: string;
  onClose: () => void;
  onSuccess: () => void;
};

export default function ReservationModal({ lot, spot, userAddress, onClose, onSuccess }: Props) {
  const [hours, setHours] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rateXlm = Number(lot.hourly_rate) / 10_000_000;
  const totalCost = calcXlmCost(lot.hourly_rate, hours);

  const handleReserve = async () => {
    setLoading(true);
    setError(null);
    try {
      const durationSeconds = hours * 3600;
      await reserveSpot(userAddress, userAddress, lot.id, spot.spot_number, durationSeconds);
      // Payment is handled separately — the reservation is on-chain
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Reservation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Reserve Spot #{spot.spot_number}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-5 space-y-3 rounded-xl bg-zinc-900/50 p-4">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">Lot</span>
            <span className="font-medium text-white">{lot.name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">Location</span>
            <span className="font-medium text-white">{lot.location}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">Rate</span>
            <span className="font-medium text-emerald-400">{rateXlm.toFixed(7)} XLM/hr</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">Spot</span>
            <span className="font-medium text-white">#{spot.spot_number}</span>
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-sm font-medium text-zinc-400 mb-1.5">
            Duration (hours)
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setHours(Math.max(1, hours - 1))}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700"
            >
              –
            </button>
            <div className="flex-1 text-center">
              <span className="text-2xl font-bold text-white">{hours}</span>
              <span className="ml-1 text-zinc-500">hrs</span>
              <p className="text-xs text-zinc-600">{formatDuration(hours * 3600)}</p>
            </div>
            <button
              onClick={() => setHours(Math.min(24, hours + 1))}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700"
            >
              +
            </button>
          </div>
        </div>

        <div className="mb-5 rounded-xl bg-gradient-to-r from-indigo-500/10 to-purple-600/10 border border-indigo-500/20 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Total Cost</span>
            <span className="text-xl font-bold text-white">{totalCost} <span className="text-sm font-normal text-zinc-500">XLM</span></span>
          </div>
          <p className="mt-1 text-xs text-zinc-600">
            Payment sent directly to lot owner via Stellar
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-800 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-700"
          >
            Cancel
          </button>
          <button
            onClick={handleReserve}
            disabled={loading}
            className="flex-1 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-500 hover:to-purple-500 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? "Reserving..." : "Reserve Spot"}
          </button>
        </div>
      </div>
    </div>
  );
}
