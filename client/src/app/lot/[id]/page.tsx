"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  CONTRACT_ADDRESS,
  setContractAddress,
  connectWallet,
  getLot,
  getLotSpots,
  getOwnerEarnings,
} from "@/hooks/contract";
import { getSpotStatusColor, getSpotStatusLabel, truncateAddress, stroopsToXlm } from "@/lib/utils";
import ReservationModal from "@/components/ReservationModal";

type Lot = {
  owner: string;
  name: string;
  location: string;
  hourly_rate: number;
  total_spots: number;
  available_spots: number;
};

type Spot = {
  lot_id: number;
  spot_number: number;
  status: number;
};

export default function LotDetail() {
  const params = useParams();
  const lotId = Number(params.id);

  const [address, setAddress] = useState<string | null>(null);
  const [lot, setLot] = useState<Lot | null>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [earnings, setEarnings] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);
  const [showReserveModal, setShowReserveModal] = useState(false);

  useEffect(() => {
    connectWallet().then(setAddress);
  }, []);

  const fetchLot = useCallback(async () => {
    if (!CONTRACT_ADDRESS) return;
    setLoading(true);
    setError(null);
    try {
      const lotData = await getLot(lotId);
      setLot({
        owner: lotData.owner,
        name: lotData.name,
        location: lotData.location,
        hourly_rate: Number(lotData.hourly_rate),
        total_spots: Number(lotData.total_spots),
        available_spots: Number(lotData.available_spots),
      });
      const spotsData = await getLotSpots(lotId);
      setSpots(spotsData.map((s: any) => ({
        lot_id: Number(s.lot_id),
        spot_number: Number(s.spot_number),
        status: Number(s.status),
      })));
      if (address) {
        const earn = await getOwnerEarnings(lotId, address);
        setEarnings(earn);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch lot");
    } finally {
      setLoading(false);
    }
  }, [lotId, address]);

  useEffect(() => {
    if (CONTRACT_ADDRESS) fetchLot();
  }, [CONTRACT_ADDRESS, fetchLot]);

  const handleSpotClick = (spot: Spot) => {
    if (spot.status !== 0) return; // Only available spots
    if (!address) {
      alert("Connect your wallet first");
      return;
    }
    setSelectedSpot(spot);
    setShowReserveModal(true);
  };

  const handleReserveSuccess = () => {
    setShowReserveModal(false);
    setSelectedSpot(null);
    fetchLot();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <svg className="h-8 w-8 animate-spin text-indigo-400" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (error || !lot) {
    return (
      <div className="mx-auto mt-16 max-w-md text-center">
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8">
          <p className="text-red-400">{error || "Lot not found"}</p>
          <Link href="/" className="mt-4 inline-block text-sm text-indigo-400 hover:text-indigo-300">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const rateXlm = stroopsToXlm(lot.hourly_rate);
  const available = spots.filter((s) => s.status === 0).length;
  const reserved = spots.filter((s) => s.status === 1).length;
  const occupied = spots.filter((s) => s.status === 2).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
          ← Dashboard
        </Link>
      </div>

      {/* Lot Header */}
      <div className="mb-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{lot.name}</h1>
            <p className="mt-1 text-zinc-400">{lot.location}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-400">
              Lot #{lotId}
            </span>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-4">
          <div className="flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 border border-zinc-800">
            <div className="text-sm text-zinc-500">Rate</div>
            <div className="font-semibold text-emerald-400">{rateXlm} XLM/hr</div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 border border-zinc-800">
            <div className="text-sm text-zinc-500">Owner</div>
            <div className="font-mono text-sm text-zinc-300">{truncateAddress(lot.owner)}</div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 border border-zinc-800">
            <div className="text-sm text-zinc-500">Total Spots</div>
            <div className="font-semibold text-white">{lot.total_spots}</div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/10 p-4 text-center">
          <div className="text-2xl font-bold text-emerald-400">{available}</div>
          <div className="text-xs text-zinc-500">Available</div>
        </div>
        <div className="rounded-xl bg-amber-500/5 border border-amber-500/10 p-4 text-center">
          <div className="text-2xl font-bold text-amber-400">{reserved}</div>
          <div className="text-xs text-zinc-500">Reserved</div>
        </div>
        <div className="rounded-xl bg-red-500/5 border border-red-500/10 p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{occupied}</div>
          <div className="text-xs text-zinc-500">Occupied</div>
        </div>
      </div>

      {/* Spots Grid */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Parking Spots</h2>
        <div className="grid grid-cols-5 gap-3 sm:grid-cols-8 md:grid-cols-10">
          {spots.map((spot) => {
            const isInteractive = spot.status === 0 && !!address;
            return (
              <button
                key={spot.spot_number}
                onClick={() => handleSpotClick(spot)}
                disabled={!isInteractive}
                className={`group relative flex flex-col items-center rounded-xl border p-4 transition-all ${
                  spot.status === 0
                    ? "border-emerald-500/20 bg-emerald-500/[0.03] hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:shadow-lg hover:shadow-emerald-500/5 cursor-pointer"
                    : spot.status === 1
                    ? "border-amber-500/20 bg-amber-500/[0.03] cursor-default"
                    : "border-red-500/20 bg-red-500/[0.03] cursor-default"
                }`}
              >
                <span className={`text-lg font-bold ${
                  spot.status === 0 ? "text-white" :
                  spot.status === 1 ? "text-amber-300" : "text-red-300"
                }`}>
                  {spot.spot_number}
                </span>
                <div className={`mt-2 h-2 w-2 rounded-full ${getSpotStatusColor(spot.status)}`} />
                <span className="mt-1 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
                  {getSpotStatusLabel(spot.status)}
                </span>
                {spot.status === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-indigo-600/90 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-xs font-bold text-white">Reserve</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reservation Modal */}
      {showReserveModal && selectedSpot && lot && (
        <ReservationModal
          lot={{ ...lot, id: lotId }}
          spot={selectedSpot}
          userAddress={address!}
          onClose={() => { setShowReserveModal(false); setSelectedSpot(null); }}
          onSuccess={handleReserveSuccess}
        />
      )}
    </div>
  );
}
