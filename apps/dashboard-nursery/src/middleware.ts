import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createSessionToken,
  attachSessionCookie,
  verifySessionToken,
} from "@/lib/auth";

async function safeJson<T = Record<string, any>>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isApiAdmin = pathname.startsWith("/api/admin");
  const adminPublicBaseUrl = process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3005";
  const adminInternalBaseUrl =
    process.env.SSO_INTERNAL_URL || process.env.INTERNAL_ADMIN_URL || "http://127.0.0.1:3005";

  // 1. SSO One-Time Token Exchange Handoff
  const ssoToken = request.nextUrl.searchParams.get("sso");

  if (ssoToken) {
    try {
      const exchangeRes = await fetch(`${adminInternalBaseUrl}/api/auth/sso/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: ssoToken, dashboardCode: "bibit_nursery" }),
        cache: "no-store",
      });

      if (exchangeRes.ok) {
        const exchangeData = await safeJson<{
          success?: boolean;
          user?: { id: string; username: string; role: string };
        }>(exchangeRes);
        if (exchangeData?.success && exchangeData.user) {
          const localToken = createSessionToken({
            id: exchangeData.user.id,
            username: exchangeData.user.username,
            role: exchangeData.user.role,
          });

          const cleanUrl = new URL(request.nextUrl.pathname, request.url);
          request.nextUrl.searchParams.forEach((val, key) => {
            if (key !== "sso") {
              cleanUrl.searchParams.append(key, val);
            }
          });

          const response = NextResponse.redirect(cleanUrl);
          return attachSessionCookie(response, localToken);
        }
      }
    } catch (e) {
      console.error("SSO Exchange Error in Nursery middleware:", e);
    }

    return NextResponse.redirect(new URL(`${adminPublicBaseUrl}/login?error=sso_failed`));
  }

  // 2. Validate Local Session Token & Central Session Revocation Status
  const localCookie = request.cookies.get("admin_session")?.value;
  if (localCookie) {
    const payload = verifySessionToken(localCookie);
    if (payload && payload.id) {
      try {
        const verifyRes = await fetch(
          `${adminInternalBaseUrl}/api/auth/verify?userId=${payload.id}`,
          { headers: { "Cache-Control": "no-cache" } }
        );

        if (verifyRes.ok) {
          const verifyData = await safeJson<{
            authenticated?: boolean;
            user?: { role?: string; allowedDashboards?: string[] };
          }>(verifyRes);
          if (verifyData?.authenticated && verifyData.user) {
            const isSuperAdmin = verifyData.user.role === "SUPER_ADMIN";
            const hasNurseryAccess =
              Array.isArray(verifyData.user.allowedDashboards) &&
              (verifyData.user.allowedDashboards.includes("bibit_nursery") ||
                verifyData.user.allowedDashboards.includes("all"));

            if (isSuperAdmin || hasNurseryAccess) {
              return NextResponse.next();
            }

            if (isApiAdmin) {
              return NextResponse.json(
                {
                  success: false,
                  error:
                    "403 Forbidden: Anda tidak memiliki hak akses untuk mengelola Dashboard Nursery.",
                },
                { status: 403 }
              );
            }
            return NextResponse.rewrite(new URL("/403", request.url));
          }
        }
      } catch (e) {
        console.warn("Central session verification check failed in Nursery:", e);
      }

      if (isApiAdmin) {
        const errRes = NextResponse.json(
          {
            success: false,
            error: "Unauthorized: Sesi Admin Pusat telah berakhir atau akses dicabut.",
          },
          { status: 401 }
        );
        errRes.cookies.delete("admin_session");
        return errRes;
      }

      const redirectRes = NextResponse.redirect(
        new URL(`${adminPublicBaseUrl}/login?error=session_expired`)
      );
      redirectRes.cookies.delete("admin_session");
      return redirectRes;
    }
  }

  // 3. Fallback: Central Session Check
  const centralCookie = request.cookies.get("admin_central_session")?.value;
  const authHeader = request.headers.get("authorization");
  const fallbackToken =
    centralCookie ||
    (authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : null);

  if (!fallbackToken) {
    if (isApiAdmin) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Token sesi Admin Utama telah berakhir atau logout.",
        },
        { status: 401 }
      );
    }

    const redirectRes = NextResponse.redirect(new URL(`${adminPublicBaseUrl}/login`));
    redirectRes.cookies.delete("admin_session");
    return redirectRes;
  }

  try {
    const verifyRes = await fetch(
      `${adminInternalBaseUrl}/api/auth/verify?token=${fallbackToken}`,
      { headers: { "Cache-Control": "no-cache" } }
    );

    if (!verifyRes.ok) {
      if (isApiAdmin) {
        return NextResponse.json({ success: false, error: "Session tidak valid" }, { status: 401 });
      }
      return NextResponse.redirect(new URL(`${adminPublicBaseUrl}/login`));
    }

    const data = await safeJson<{
      authenticated?: boolean;
      user?: { role?: string; allowedDashboards?: string[] };
    }>(verifyRes);
    if (!data?.authenticated || !data.user) {
      if (isApiAdmin) {
        return NextResponse.json({ success: false, error: "Sesi telah berakhir" }, { status: 401 });
      }
      return NextResponse.redirect(new URL(`${adminPublicBaseUrl}/login`));
    }

    const user = data.user;
    const isSuperAdmin = user.role === "SUPER_ADMIN";
    const hasNurseryAccess =
      Array.isArray(user.allowedDashboards) &&
      (user.allowedDashboards.includes("bibit_nursery") ||
        user.allowedDashboards.includes("all"));

    if (!isSuperAdmin && !hasNurseryAccess) {
      if (isApiAdmin) {
        return NextResponse.json(
          {
            success: false,
            error:
              "403 Forbidden: Anda tidak memiliki hak akses untuk mengelola Dashboard Nursery.",
          },
          { status: 403 }
        );
      }
      return NextResponse.rewrite(new URL("/403", request.url));
    }

    return NextResponse.next();
  } catch (error) {
    console.warn("Middleware verify request error in Nursery:", error);
    if (isApiAdmin) {
      return NextResponse.json(
        { success: false, error: "Gagal memverifikasi sesi ke server pusat" },
        { status: 401 }
      );
    }
    return NextResponse.redirect(
      new URL(`${adminPublicBaseUrl}/login?error=connection_error`)
    );
  }
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
