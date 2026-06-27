"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  getAllLots,
  CONTRACT_ADDRESS,
  connectWallet,
} from "@/hooks/contract";
import { truncateAddress, stroopsToXlm } from "@/lib/utils";

type Lot = {
  owner: string;
  name: string;
  location: string;
  hourly_rate: number;
  total_spots: number;
  available_spots: number;
};

type LotWithId = Lot & { id: number };

export default function Contract() {
  const [lots, setLots] = useState<LotWithId[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [walletAddr, setWalletAddr] = useState<string | null>(null);

  const refreshWallet = useCallback(async () => {
    try {
      const addr = await connectWallet();
      setWalletAddr(addr);
    } catch {
      setWalletAddr(null);
    }
  }, []);

  useEffect(() => {
    refreshWallet();
    const interval = setInterval(refreshWallet, 2000);
    return () => clearInterval(interval);
  }, [refreshWallet]);

  const fetchLots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAllLots();
      const typed = result.map((lot: any, i: number) => ({
        ...lot,
        id: i + 1,
        hourly_rate: Number(lot.hourly_rate),
      }));
      setLots(typed);
    } catch (err: any) {
      setError(err.message || "Failed to fetch lots");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLots();
  }, [fetchLots]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Parking Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Contract: <span className="font-mono text-indigo-400">{truncateAddress(CONTRACT_ADDRESS)}</span>
          </p>
        </div>
        <button
          onClick={fetchLots}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-all hover:bg-zinc-700 active:scale-95"
        >
          <svg className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path d="M12 8v4l3 3" />
          </svg>
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Lots grid */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Available Parking Lots</h2>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <svg className="h-8 w-8 animate-spin text-indigo-400" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : lots.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/30 px-6 py-12 text-center">
            <p className="text-zinc-400">No parking lots registered yet.</p>
            <p className="mt-1 text-sm text-zinc-600">Visit the Owner Dashboard to register a lot.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lots.map((lot) => (
              <Link
                key={lot.id}
                href={`/lot/${lot.id}`}
                className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition-all hover:border-zinc-700 hover:bg-zinc-900 hover:shadow-lg hover:shadow-indigo-500/5"
              >
                <div className="mb-3 flex items-start justify-between">
                  <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors">
                    {lot.name}
                  </h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    lot.available_spots > 0
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-red-500/10 text-red-400"
                  }`}>
                    {lot.available_spots}/{lot.total_spots} free
                  </span>
                </div>
                <p className="mb-2 text-sm text-zinc-400">{lot.location}</p>
                <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
                  <span className="text-sm font-medium text-zinc-300">
                    {stroopsToXlm(lot.hourly_rate)} XLM/hr
                  </span>
                  <span className="text-xs text-zinc-600">
                    {truncateAddress(lot.owner)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick wallet status */}
      <div className="mt-8 text-center text-xs text-zinc-600">
        {walletAddr ? (
          <span>Connected: {truncateAddress(walletAddr)}</span>
        ) : (
          <span>Connect Freighter wallet to reserve spots</span>
        )}
      </div>
    </div>
  );
}
