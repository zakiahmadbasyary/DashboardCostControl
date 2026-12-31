import {
  DashboardFilter,
  LocationFilter,
  LocationTrendPoint,
  MonthlyLocationTrendResponse,
  LocationData,
  GroupCostData,
  ActivityData,
  HistoryActivityData,
  KelengkapanData,
  AkumBahanData,
} from "@/types/dashboard";

export const dashboardService = {
  async getTrendData(filters: DashboardFilter): Promise<LocationTrendPoint[]> {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.jenisBibit) params.set("jenisBibit", filters.jenisBibit);
      if (filters.kelasBibit) params.set("kelasBibit", filters.kelasBibit);
      if (filters.groupCost) params.set("groupCost", filters.groupCost);

      const res = await fetch(`/api/dashboard/trend?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/trend failed:", error);
    }

    return [];
  },

  async getMonthlyCumulativeTrend(
    filters: DashboardFilter,
    month?: string
  ): Promise<MonthlyLocationTrendResponse> {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.jenisBibit) params.set("jenisBibit", filters.jenisBibit);
      if (filters.kelasBibit) params.set("kelasBibit", filters.kelasBibit);
      if (filters.groupCost) params.set("groupCost", filters.groupCost);
      if (month) params.set("month", month);

      const res = await fetch(`/api/dashboard/trend-monthly?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.locations)) {
          return data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/trend-monthly failed:", error);
    }

    return {
      availableMonths: [],
      selectedMonth: "",
      selectedMonthLabel: "",
      locations: [],
    };
  },

  async getLocations(
    globalFilters: DashboardFilter,
    locationFilters: LocationFilter
  ): Promise<LocationData[]> {
    try {
      const params = new URLSearchParams();
      if (globalFilters.status) params.set("status", globalFilters.status);
      if (globalFilters.jenisBibit) params.set("jenisBibit", globalFilters.jenisBibit);
      if (globalFilters.kelasBibit) params.set("kelasBibit", globalFilters.kelasBibit);
      if (globalFilters.groupCost) params.set("groupCost", globalFilters.groupCost);
      if (locationFilters.umur !== undefined && locationFilters.umur !== null) {
        const uVal = Array.isArray(locationFilters.umur)
          ? locationFilters.umur.join(",")
          : String(locationFilters.umur);
        params.set("umur", uVal);
      }
      if (locationFilters.wilayah) {
        const wVal = Array.isArray(locationFilters.wilayah)
          ? locationFilters.wilayah.join(",")
          : locationFilters.wilayah;
        params.set("wilayah", wVal);
      }

      const res = await fetch(`/api/dashboard/locations?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/locations failed:", error);
    }

    return [];
  },

  async getGroupCosts(lokasi: string): Promise<GroupCostData[]> {
    try {
      if (!lokasi) return [];

      const params = new URLSearchParams({ lokasi });
      const res = await fetch(`/api/dashboard/group-costs?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/group-costs failed:", error);
    }

    return [];
  },

  async getActivities(groupCost: string, lokasi?: string): Promise<ActivityData[]> {
    try {
      if (!groupCost && !lokasi) return [];

      const params = new URLSearchParams();
      if (groupCost) params.set("groupCost", groupCost);
      if (lokasi) params.set("lokasi", lokasi);

      const res = await fetch(`/api/dashboard/activities?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/activities failed:", error);
    }

    return [];
  },

  async getHistoryActivities(lokasi: string, groupCost?: string): Promise<HistoryActivityData[]> {
    try {
      if (!lokasi) return [];

      const params = new URLSearchParams({ lokasi });
      if (groupCost && groupCost !== "all" && groupCost !== "Semua") {
        params.set("groupCost", groupCost);
      }

      const res = await fetch(`/api/dashboard/history-activities?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          return json.data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/history-activities failed:", error);
    }

    return [];
  },

  async getKelengkapan(rowLabels: string): Promise<KelengkapanData[]> {
    try {
      if (!rowLabels) return [];

      const params = new URLSearchParams({ rowLabels });
      const res = await fetch(`/api/dashboard/kelengkapan?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          return json.data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/kelengkapan failed:", error);
    }

    return [];
  },

  async getAkumBahan(lokasi: string): Promise<AkumBahanData[]> {
    try {
      if (!lokasi) return [];

      const params = new URLSearchParams({ lokasi });
      const res = await fetch(`/api/dashboard/akum-bahan?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          return json.data;
        }
      }
    } catch (error) {
      console.error("API call /api/dashboard/akum-bahan failed:", error);
    }

    return [];
  },
};
