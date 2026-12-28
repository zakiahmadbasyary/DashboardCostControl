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

      const json = await res.json();
      if (!res.ok || !json.success) {
        onProgress({
          fileName: file.name,
          fileSize: file.size,
          status: "error",
          progressPercentage: 100,
          message: json.message || "Gagal memproses berkas Excel.",
        });
        return;
      }

      onProgress({
        fileName: file.name,
        fileSize: file.size,
        status: "success",
        progressPercentage: 100,
        message: json.message,
      });
    } catch (error) {
      onProgress({
        fileName: file.name,
        fileSize: file.size,
        status: "error",
        progressPercentage: 100,
        message: error instanceof Error ? error.message : "Terjadi kesalahan jaringan saat mengunggah.",
      });
    }
  },

  async resetCategory(
    scope: NurseryScope,
    category: string
  ): Promise<{ success: boolean; message: string }> {
    const res = await fetch("/api/admin/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, category }),
    });
    const json = await res.json();
    return {
      success: Boolean(res.ok && json.success),
      message: json.message || "Gagal mengosongkan data.",
    };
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
    return res.json();
  },
};
