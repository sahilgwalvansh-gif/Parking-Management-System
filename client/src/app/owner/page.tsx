"use client";

import { useState, useCallback } from "react";
import {
  CONTRACT_ADDRESS,
  connectWallet,
  registerLot,
  init,
  getAllLots,
  getOwnerEarnings,
} from "@/hooks/contract";
import { truncateAddress, stroopsToXlm } from "@/lib/utils";

type Lot = {
  id: number;
  owner: string;
  name: string;
  location: string;
  hourly_rate: number;
  total_spots: number;
  available_spots: number;
};

export default function OwnerDashboard() {
  const [address, setAddress] = useState<string | null>(null);
  const [lots, setLots] = useState<Lot[]>([]);
  const [earnings, setEarnings] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register form
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [hourlyRate, setHourlyRate] = useState("0.001"); // XLM
  const [totalSpots, setTotalSpots] = useState("10");

  const refreshWallet = useCallback(async () => {
    const addr = await connectWallet();
    setAddress(addr);
  }, []);

  const fetchOwnerData = useCallback(async () => {
    if (!CONTRACT_ADDRESS || !address) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getAllLots();
      const typed = (result as any[]).map((lot: any, i: number) => ({
        id: i + 1,
        ...lot,
        hourly_rate: Number(lot.hourly_rate),
      }));
      const ownerLots = typed.filter((l) => l.owner === address);
      setLots(ownerLots);

      // Fetch earnings for each lot
      const earningsMap: Record<string, number> = {};
      for (const lot of ownerLots) {
        try {
          const earn = await getOwnerEarnings(lot.id, address);
          earningsMap[lot.id] = earn;
        } catch {
          earningsMap[lot.id] = 0;
        }
      }
      setEarnings(earningsMap);
    } catch (err: any) {
      setError(err.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, [address]);

  const handleInit = async () => {
    if (!address) return;
    try {
      await init(address);
      alert("Contract initialized!");
    } catch (err: any) {
      alert(err.message || "Init failed (may already be initialized)");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return;
    setRegistering(true);
    setError(null);
    try {
      const rateInStroops = Math.round(parseFloat(hourlyRate) * 10_000_000);
      await registerLot(
        address,
        address,
        name,
        location,
        rateInStroops,
        parseInt(totalSpots)
      );
      setName("");
      setLocation("");
      setHourlyRate("0.001");
      setTotalSpots("10");
      await fetchOwnerData();
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Owner Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {address ? truncateAddress(address) : "Connect your wallet"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchOwnerData}
            disabled={loading}
            className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Register Lot Form */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Register New Lot</h2>
            <button
              onClick={handleInit}
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700"
            >
              Init Contract
            </button>
          </div>
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400">Lot Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Downtown Garage"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="123 Main St, City"
                className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-400">Hourly Rate (XLM)</label>
                <input
                  type="number"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  required
                  step="0.0001"
                  min="0.0001"
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-400">Total Spots</label>
                <input
                  type="number"
                  value={totalSpots}
                  onChange={(e) => setTotalSpots(e.target.value)}
                  required
                  min="1"
                  max="100"
                  className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={registering || !address}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-500 hover:to-purple-500 active:scale-[0.98] disabled:opacity-50"
            >
              {registering ? "Registering..." : "Register Lot"}
            </button>
          </form>
        </div>

        {/* My Lots */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">My Lots</h2>
          {lots.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">
              {address ? "No lots registered yet." : "Connect wallet to see your lots."}
            </div>
          ) : (
            <div className="space-y-3">
              {lots.map((lot) => (
                <div key={lot.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-white">{lot.name}</h3>
                      <p className="text-sm text-zinc-400">{lot.location}</p>
                    </div>
                    <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-400">
                      #{lot.id}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-zinc-800 px-2 py-1.5">
                      <p className="text-zinc-500">Rate</p>
                      <p className="font-medium text-white">{stroopsToXlm(lot.hourly_rate)} XLM/h</p>
                    </div>
                    <div className="rounded-lg bg-zinc-800 px-2 py-1.5">
                      <p className="text-zinc-500">Spots</p>
                      <p className="font-medium text-white">{lot.available_spots}/{lot.total_spots}</p>
                    </div>
                    <div className="rounded-lg bg-zinc-800 px-2 py-1.5">
                      <p className="text-zinc-500">Earnings</p>
                      <p className="font-medium text-emerald-400">{stroopsToXlm(earnings[lot.id] || 0)} XLM</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
