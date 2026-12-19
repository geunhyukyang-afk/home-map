// 커플부동산 로그인 서버 (클라우드플레어 워커, 무료 요금제)
// 하는 일: 카카오·네이버가 돌려준 인증 코드를 받아 본인 확인 → 파이어베이스 로그인 표를 만들어 돌려줌
// 비밀값은 코드에 적지 않고 워커 설정의 "변수 및 비밀"에 넣습니다:
//   ALLOW_ORIGIN        예) https://geunhyukyang-afk.github.io
//   KAKAO_REST_KEY      카카오 REST API 키
//   KAKAO_CLIENT_SECRET (선택) 카카오 보안 코드
//   NAVER_CLIENT_ID / NAVER_CLIENT_SECRET
//   FB_CLIENT_EMAIL / FB_PRIVATE_KEY   파이어베이스 서비스 계정 (비공개 키 JSON의 client_email, private_key)
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
async function fbToken(env, uid) {
  const now = Math.floor(Date.now() / 1000);
  const body = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc({
    iss: env.FB_CLIENT_EMAIL, sub: env.FB_CLIENT_EMAIL,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    iat: now, exp: now + 3600, uid });
  const pem = env.FB_PRIVATE_KEY.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  return body + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body)));
}
const form = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v));
async function kakao(env, { code, redirect_uri }) {
  const t = await (await fetch('https://kauth.kakao.com/oauth/token', { method: 'POST', body: form({
    grant_type: 'authorization_code', client_id: env.KAKAO_REST_KEY, client_secret: env.KAKAO_CLIENT_SECRET, redirect_uri, code }) })).json();
  if (!t.access_token) throw new Error('kakao token');
  const u = await (await fetch('https://kapi.kakao.com/v2/user/me', { headers: { authorization: 'Bearer ' + t.access_token } })).json();
  if (!u.id) throw new Error('kakao user');
  return { uid: 'kakao:' + u.id, name: (u.kakao_account && u.kakao_account.profile && u.kakao_account.profile.nickname) || '' };
}
async function naver(env, { code, state }) {
  const t = await (await fetch('https://nid.naver.com/oauth2.0/token?' + form({
    grant_type: 'authorization_code', client_id: env.NAVER_CLIENT_ID, client_secret: env.NAVER_CLIENT_SECRET, code, state }))).json();
  if (!t.access_token) throw new Error('naver token');
  const u = await (await fetch('https://openapi.naver.com/v1/nid/me', { headers: { authorization: 'Bearer ' + t.access_token } })).json();
  if (!u.response || !u.response.id) throw new Error('naver user');
  return { uid: 'naver:' + u.response.id, name: u.response.nickname || u.response.name || '' };
}
export default {
  async fetch(req, env) {
    const cors = { 'access-control-allow-origin': env.ALLOW_ORIGIN, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST,OPTIONS', vary: 'origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST' || req.headers.get('origin') !== env.ALLOW_ORIGIN) return new Response('no', { status: 403, headers: cors });
    try {
      const kind = new URL(req.url).pathname.replace(/^\/+/, ''), b = await req.json();
      const who = kind === 'kakao' ? await kakao(env, b) : kind === 'naver' ? await naver(env, b) : null;
      if (!who) return new Response('no', { status: 404, headers: cors });
      return Response.json({ token: await fbToken(env, who.uid), name: who.name }, { headers: cors });
    } catch (e) { return new Response('fail', { status: 400, headers: cors }); }
  }
};
