"use client";

import { useState, useEffect, useCallback } from "react";
import { connectWallet, ensureWalletConnected } from "@/hooks/contract";
import { truncateAddress } from "@/lib/utils";

export default function WalletConnect() {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const addr = await connectWallet();
        if (addr) setAddress(addr);
      } catch {
        // Not connected
      }
    })();
  }, []);

  const handleConnect = useCallback(async () => {
    setConnecting(true);
    try {
      const addr = await ensureWalletConnected();
      setAddress(addr);
    } catch (err: any) {
      alert(err.message || "Failed to connect wallet");
    } finally {
      setConnecting(false);
    }
  }, []);

  return (
    <div>
      {address ? (
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-sm font-medium text-zinc-300">
            {truncateAddress(address)}
          </span>
        </div>
      ) : (
        <button
          onClick={handleConnect}
          disabled={connecting}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-500 hover:to-purple-500 hover:shadow-xl hover:shadow-indigo-500/30 active:scale-95 disabled:opacity-50"
        >
          {connecting ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Connecting
            </>
          ) : (
            <>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path d="M9 9.5a3 3 0 016 0c0 1.5-2 2.5-2 2.5" />
                <path d="M12 16v.01" />
              </svg>
              Connect Wallet
            </>
          )}
        </button>
      )}
    </div>
  );
}
