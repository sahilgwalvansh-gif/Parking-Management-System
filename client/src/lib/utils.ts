export function truncateAddress(addr: string): string {
  if (!addr) return "";
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function stroopsToXlm(stroops: string | number | bigint): string {
  const num = Number(stroops);
  return (num / 10_000_000).toFixed(7);
}

export function xlmToStroops(xlm: string | number): bigint {
  return BigInt(Math.round(Number(xlm) * 10_000_000));
}

export function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toLocaleString();
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function getSpotStatusLabel(status: number): string {
  switch (status) {
    case 0: return "Available";
    case 1: return "Reserved";
    case 2: return "Occupied";
    default: return "Unknown";
  }
}

export function getSpotStatusColor(status: number): string {
  switch (status) {
    case 0: return "bg-emerald-500";
    case 1: return "bg-amber-500";
    case 2: return "bg-red-500";
    default: return "bg-gray-500";
  }
}
