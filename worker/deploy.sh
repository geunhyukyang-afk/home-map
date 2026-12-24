#!/usr/bin/env bash
# 카카오 로그인 서버를 Cloudflare 무료 요금제에 올립니다. 카드 등록이 필요 없습니다.
# 구글 클라우드 셸에서 실행: bash worker/deploy.sh
# 비밀값은 보이지 않게 입력받아 Cloudflare 비밀 저장소에만 넣고, 임시 파일은 끝나면 지웁니다.
set -euo pipefail
cd "$(dirname "$0")"
umask 077

PROJECT=geunhyuk-4271a
SA="couple-signin@$PROJECT.iam.gserviceaccount.com"
ORIGIN=https://geunhyukyang-afk.github.io
CF=https://api.cloudflare.com/client/v4
export WRANGLER_SEND_METRICS=false
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
stop() { echo; echo "멈춤: $1"; exit 1; }
retry() { local n; for n in 1 2 3 4 5 6; do "$@" >/dev/null && return 0; sleep 5; done; return 1; }
json() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let v;try{v=JSON.parse(s)}catch{};for(const k of process.argv[1].split("."))v=v?.[k];console.log(v??"")})' "$1"; }

echo '1/4 구글 프로젝트 확인'
gcloud projects describe "$PROJECT" --format='value(projectId)' >/dev/null 2>&1 \
  || stop '이 구글 계정으로는 프로젝트를 열 수 없습니다. 파이어베이스를 만든 계정으로 다시 여세요.'
if ! node -e 'const [a,b]=process.versions.node.split(".");process.exit(a>22||a==22&&b>=19?0:1)' 2>/dev/null; then
  set +u; { . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" && nvm install 22; } >/dev/null 2>&1 || stop 'Node 22.19 이상이 필요합니다.'; set -u
fi

echo '2/4 비밀값 입력 (붙여 넣어도 화면에 보이지 않습니다)'
read -rsp 'Cloudflare API 토큰: ' CLOUDFLARE_API_TOKEN; echo
export CLOUDFLARE_API_TOKEN
cf() { curl -sS -m 30 -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' "$@"; }
CLOUDFLARE_ACCOUNT_ID=$(cf "$CF/accounts" | json result.0.id)
[ -n "$CLOUDFLARE_ACCOUNT_ID" ] || stop 'Cloudflare 토큰이 맞지 않습니다. "Edit Cloudflare Workers" 템플릿으로 만들었는지 확인하세요.'
export CLOUDFLARE_ACCOUNT_ID
read -rsp '카카오 클라이언트 시크릿: ' SECRET; echo
[ -n "$SECRET" ] || stop '클라이언트 시크릿이 비어 있습니다.'
# 길찾기(도보, 대중교통) 서버용. 무료 횟수가 있는 카카오 "부동산" 앱(1699442)의 REST API 키여야 한다. 비워 두면 서버만 올리고 키는 나중에 넣는다.
read -rsp '카카오 "부동산" 앱 REST API 키 (길찾기용, 지금 없으면 그냥 Enter): ' ROUTE_KEY; echo

echo '3/4 로그인 전용 구글 계정'
gcloud services enable iam.googleapis.com --project "$PROJECT"
gcloud iam service-accounts describe "$SA" --project "$PROJECT" >/dev/null 2>&1 \
  || gcloud iam service-accounts create couple-signin --display-name='커플부동산 로그인 서버' --project "$PROJECT"
for ROLE in roles/firebaseauth.viewer roles/datastore.user; do
  retry gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="$ROLE" --condition=None \
    || stop '권한을 주지 못했습니다. 프로젝트 소유자 계정인지 확인하세요.'
done
retry gcloud iam service-accounts keys create "$TMP/key.json" --iam-account="$SA" --project "$PROJECT" \
  || stop '로그인 서버용 키를 만들지 못했습니다.'
KEY_ID=$(json private_key_id < "$TMP/key.json")
SECRET="$SECRET" node -e '
  const fs=require("fs"),[from,to]=process.argv.slice(1),k=JSON.parse(fs.readFileSync(from))
  fs.writeFileSync(to,JSON.stringify({KAKAO_CLIENT_SECRET:process.env.SECRET,SA_EMAIL:k.client_email,SA_KEY:k.private_key}))
' "$TMP/key.json" "$TMP/secrets.json"
unset SECRET

echo '4/4 서버 올리기'
SUB=$(cf "$CF/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/subdomain" | json result.subdomain)
if [ -z "$SUB" ]; then
  SUB=$(cf -X PUT "$CF/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/subdomain" -d "{\"subdomain\":\"couple-$(od -An -N4 -tx1 /dev/urandom | tr -d ' ')\"}" | json result.subdomain)
  [ -n "$SUB" ] || stop 'Cloudflare 서버 주소를 만들지 못했습니다. Cloudflare에서 이메일 인증을 마쳤는지 확인하세요.'
fi
npx -y wrangler@4.176.2 deploy --secrets-file "$TMP/secrets.json"

URL="https://couple-signin.$SUB.workers.dev/unified"
echo '새 주소가 열리기를 기다립니다 (최대 3분)'
ANSWER=
for _ in $(seq 18); do
  ANSWER=$(curl -sS -m 20 -X POST "$URL" -H "Origin: $ORIGIN" -H 'Content-Type: application/json' -d '{"action":"status"}' 2>/dev/null || true)
  [ "$ANSWER" = '{"reason":"reauth"}' ] && break
  sleep 10
done
[ "$ANSWER" = '{"reason":"reauth"}' ] || stop "서버가 예상과 다르게 답했습니다: ${ANSWER:0:200}"
# 다시 실행했을 때 남는, 이 전용 계정의 예전 키 정리
for OLD in $(gcloud iam service-accounts keys list --iam-account="$SA" --project "$PROJECT" --managed-by=user --format='value(name.basename())'); do
  [ "$OLD" = "$KEY_ID" ] || gcloud iam service-accounts keys delete "$OLD" --iam-account="$SA" --project "$PROJECT" --quiet
done
# 길찾기 서버(izip-route)는 로그인 서버와 따로 올린다. 구글 계정 열쇠가 든 로그인 서버와 섞지 않기 위해서다.
# 여기서 실패해도 로그인 서버는 이미 올라가 있으므로 멈추지 않고 알리기만 한다.
ROUTE=
if [ -n "$ROUTE_KEY" ]; then
  ROUTE_KEY="$ROUTE_KEY" node -e 'require("fs").writeFileSync(process.argv[1],JSON.stringify({KAKAO_REST_KEY:process.env.ROUTE_KEY}))' "$TMP/route.json"
  (cd route && npx -y wrangler@4.176.2 deploy --secrets-file "$TMP/route.json") && ROUTE="https://izip-route.$SUB.workers.dev" || echo '길찾기 서버를 올리지 못했습니다. 로그인 서버는 정상입니다.'
else
  (cd route && npx -y wrangler@4.176.2 deploy) && ROUTE="https://izip-route.$SUB.workers.dev (키 없음)" || echo '길찾기 서버를 올리지 못했습니다. 로그인 서버는 정상입니다.'
fi
unset ROUTE_KEY
echo
echo '완료. 아래 줄은 공개돼도 되는 값입니다. Claude에게 붙여 넣어 주세요.'
echo "server: $URL"
[ -z "$ROUTE" ] || echo "route: $ROUTE"
