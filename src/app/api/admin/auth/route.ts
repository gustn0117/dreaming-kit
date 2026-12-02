import { NextRequest, NextResponse } from "next/server";
import { createSessionToken } from "@/lib/admin-auth";
import { clientIp, isLoginLimited, recordLoginFail, clearLoginFails, LOGIN_LIMIT_MESSAGE } from '@/lib/login-rate-limit';

async function limitedPOST(request: NextRequest) {
  const { password } = await request.json();

  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const token = createSessionToken();
  const response = NextResponse.json({ success: true });

  response.cookies.set("admin_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24,
    path: "/",
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("admin_session");
  return response;
}

// 로그인 실패 횟수 제한 (방문자 IP 기준). 원래 처리 로직은 그대로 둔다.
export async function POST(request: Request, ...rest: any[]) {
  const ip = clientIp(request);
  if (isLoginLimited(ip)) {
    return new Response(JSON.stringify({ error: LOGIN_LIMIT_MESSAGE }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const res: Response = await (limitedPOST as any)(request, ...rest);
  if (res.status === 401) recordLoginFail(ip);
  else if (res.ok) clearLoginFails(ip);
  return res;
}
