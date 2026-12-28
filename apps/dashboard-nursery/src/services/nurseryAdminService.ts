export type NurseryScope = "wip" | "hpp";

export interface UploadProgress {
  fileName: string;
  fileSize: number;
  status: "uploading" | "validating" | "success" | "error";
  progressPercentage: number;
  message: string;
}

export interface PreviewResponse {
  success: boolean;
  message?: string;
  error?: string;
  data: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  filterOptions?: {
    wilayahList?: string[];
    statusList?: string[];
    periodeList?: number[];
    tahunList?: number[];
  };
}

/**
 * Safely parse a fetch Response as JSON without throwing `Unexpected end of JSON input`
 * when the server returns an empty body, redirect, or HTML error page.
 */
export async function safeParseJson<T = Record<string, unknown>>(
  res: Response
): Promise<{ parsed: T | null; rawText: string }> {
  try {
    const rawText = await res.text();
    if (!rawText || !rawText.trim()) {
      return { parsed: null, rawText: "" };
    }
    return { parsed: JSON.parse(rawText) as T, rawText };
  } catch {
    return { parsed: null, rawText: "" };
  }
}

export const nurseryAdminService = {
  async uploadFile(
    scope: NurseryScope,
    category: string,
    file: File,
    onProgress: (p: UploadProgress) => void
  ): Promise<void> {
    onProgress({
      fileName: file.name,
      fileSize: file.size,
      status: "uploading",
      progressPercentage: 30,
      message: `Mengunggah berkas ${file.name}...`,
    });

    try {
      const formData = new FormData();
      formData.append("scope", scope);
      formData.append("category", category);
      formData.append("file", file);

      onProgress({
        fileName: file.name,
        fileSize: file.size,
        status: "validating",
        progressPercentage: 65,
        message: "Memvalidasi dan menyimpan data ke database...",
      });

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const { parsed, rawText } = await safeParseJson<{
        success?: boolean;
        message?: string;
        error?: string;
      }>(res);

      if (!res.ok || !parsed?.success) {
        const fallbackMsg =
          parsed?.message ||
          parsed?.error ||
          (rawText ? rawText.slice(0, 180) : `HTTP ${res.status}: Respons server tidak valid.`);
        onProgress({
          fileName: file.name,
          fileSize: file.size,
          status: "error",
          progressPercentage: 100,
          message: fallbackMsg,
        });
        return;
      }

      onProgress({
        fileName: file.name,
        fileSize: file.size,
        status: "success",
        progressPercentage: 100,
        message: parsed.message || "Berhasil mengunggah data.",
      });
    } catch (error) {
      onProgress({
        fileName: file.name,
        fileSize: file.size,
        status: "error",
        progressPercentage: 100,
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan jaringan saat mengunggah.",
      });
    }
  },

  async resetCategory(
    scope: NurseryScope,
    category: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope, category }),
      });
      const { parsed } = await safeParseJson<{
        success?: boolean;
        message?: string;
        error?: string;
      }>(res);
      return {
        success: Boolean(res.ok && parsed?.success),
        message:
          parsed?.message ||
          parsed?.error ||
          `Gagal mengosongkan data (HTTP ${res.status}).`,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Gagal terhubung ke server.",
      };
    }
  },

  downloadTemplate(scope: NurseryScope, category: string) {
    window.open(
      `/api/admin/template?scope=${encodeURIComponent(scope)}&category=${encodeURIComponent(category)}`,
      "_blank"
    );
  },

  async getPreview(params: {
    scope: NurseryScope;
    table: string;
    search?: string;
    page?: number;
    limit?: number;
    wilayah?: string;
    status?: string;
    periode?: string;
    tahun?: string;
  }): Promise<PreviewResponse> {
    const qs = new URLSearchParams({
      scope: params.scope,
      table: params.table,
      page: String(params.page || 1),
      limit: String(params.limit || 50),
    });
    if (params.search) qs.set("search", params.search);
    if (params.wilayah && params.wilayah !== "all") qs.set("wilayah", params.wilayah);
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.periode && params.periode !== "all") qs.set("periode", params.periode);
    if (params.tahun && params.tahun !== "all") qs.set("tahun", params.tahun);

    const res = await fetch(`/api/admin/preview?${qs.toString()}`, { cache: "no-store" });
    const { parsed } = await safeParseJson<PreviewResponse>(res);
    if (!parsed) {
      return {
        success: false,
        message: `Gagal memuat preview (HTTP ${res.status}).`,
        data: [],
        total: 0,
        page: 1,
        limit: params.limit || 50,
        totalPages: 1,
      };
    }
    return parsed;
  },
};
