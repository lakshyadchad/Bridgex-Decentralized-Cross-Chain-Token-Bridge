import { useQuery } from "@tanstack/react-query";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function fetchJson(path) {
  const response = await fetch(`${apiUrl}${path}`);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

export function useBridgeStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: () => fetchJson("/api/stats"),
    refetchInterval: 10000,
    retry: 1
  });
}

export function useTransfers(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return useQuery({
    queryKey: ["transfers", status],
    queryFn: () => fetchJson(`/api/transfers${query}`),
    refetchInterval: 8000,
    retry: 1
  });
}

export function useFraudAlerts() {
  return useQuery({
    queryKey: ["fraud-alerts"],
    queryFn: () => fetchJson("/api/fraud/alerts"),
    refetchInterval: 8000,
    retry: 1
  });
}

export function useChains() {
  return useQuery({
    queryKey: ["chains"],
    queryFn: () => fetchJson("/api/chains"),
    staleTime: 60000,
    retry: 1
  });
}
