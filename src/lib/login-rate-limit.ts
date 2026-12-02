// 관리자 로그인 실패 횟수 제한 (방문자 IP 기준, 메모리 저장)
// Cloudflare 터널 뒤라서 실제 방문자 IP는 CF-Connecting-IP 헤더로만 구분한다.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILS = 10;
const fails = new Map<string, { count: number; first: number }>();

export function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') || 'unknown';
}

export function isLoginLimited(ip: string): boolean {
  const entry = fails.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    fails.delete(ip);
    return false;
  }
  return entry.count >= MAX_FAILS;
}

export function recordLoginFail(ip: string): void {
  const now = Date.now();
  if (fails.size > 5000) {
    fails.forEach((value, key) => {
      if (now - value.first > WINDOW_MS) fails.delete(key);
    });
  }
  const entry = fails.get(ip);
  if (!entry || now - entry.first > WINDOW_MS) fails.set(ip, { count: 1, first: now });
  else entry.count += 1;
}

export function clearLoginFails(ip: string): void {
  fails.delete(ip);
}

export const LOGIN_LIMIT_MESSAGE = '로그인 시도가 너무 많습니다. 10분 후 다시 시도해 주세요.';
