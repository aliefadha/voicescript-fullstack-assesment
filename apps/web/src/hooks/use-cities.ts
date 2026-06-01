import { useQuery } from "@tanstack/react-query";

export function useIndonesiaCities() {
  return useQuery({
    queryKey: ["indonesiaCities"],
    queryFn: async () => {
      const res = await fetch("https://countriesnow.space/api/v0.1/countries/cities", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ country: "indonesia" }),
      });

      if (!res.ok) {
        throw new Error("Failed to fetch cities from API");
      }

      const json = (await res.json()) as { error: boolean; msg: string; data: string[] };
      
      // Sort cities alphabetically for a better UX in the dropdown
      return (json.data || []).sort((a, b) => a.localeCompare(b));
    },
    staleTime: 24 * 60 * 60 * 1000, // Cache for 24 hours since city list is static
  });
}
