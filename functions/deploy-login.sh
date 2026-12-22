#!/usr/bin/env bash
# 카카오 로그인 서버(unified)만 올립니다. 구글 클라우드 셸에서 실행하세요.
#   bash functions/deploy-login.sh
# 비밀값은 화면에 보이지 않게 입력받아 Secret Manager에만 저장합니다.
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT=geunhyuk-4271a
REGION=asia-northeast3
CALLBACK=https://geunhyukyang-afk.github.io/home-map/app/
SA="couple-signin@$PROJECT.iam.gserviceaccount.com"
ENV_FILE="functions/.env.$PROJECT"
fb() { npx -y firebase-tools@16 "$@" --project "$PROJECT"; }
stop() { echo; echo "멈춤: $1"; exit 1; }

echo '1/5 프로젝트 확인'
gcloud projects describe "$PROJECT" --format='value(projectId)' >/dev/null 2>&1 \
  || stop '이 구글 계정으로는 프로젝트를 열 수 없습니다. 파이어베이스를 만든 계정으로 다시 여세요.'
[ "$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || true)" != False ] \
  || stop 'Blaze 요금제가 아직 켜져 있지 않습니다. 파이어베이스 콘솔에서 먼저 바꿔 주세요.'

if [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -lt 22 ]; then
  set +u; . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" 2>/dev/null && nvm install 22 >/dev/null || stop 'Node 22 이상이 필요합니다.'; set -u
fi

echo '2/5 카카오 값 입력'
read -rp '카카오 REST API 키: ' REST_KEY
[[ "$REST_KEY" =~ ^[0-9a-f]{32}$ ]] || stop 'REST API 키는 영문 소문자와 숫자 32자리입니다.'
read -rsp '카카오 클라이언트 시크릿 (입력해도 보이지 않습니다): ' SECRET; echo
[ -n "$SECRET" ] || stop '클라이언트 시크릿이 비어 있습니다.'

touch "$ENV_FILE"
KEEP=$(grep -vE '^(KAKAO_REST_KEY|APP_CALLBACK)=' "$ENV_FILE" || true)
printf '%s\n' ${KEEP:+"$KEEP"} "KAKAO_REST_KEY=$REST_KEY" "APP_CALLBACK=$CALLBACK" > "$ENV_FILE"

echo '3/5 서버 전용 계정과 권한'
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com secretmanager.googleapis.com --project "$PROJECT"
gcloud iam service-accounts describe "$SA" --project "$PROJECT" >/dev/null 2>&1 \
  || gcloud iam service-accounts create couple-signin --display-name='커플부동산 로그인 서버' --project "$PROJECT"
# 새 계정은 권한을 줄 수 있을 때까지 잠시 걸릴 수 있습니다.
retry() { local n; for n in 1 2 3 4 5; do "$@" >/dev/null && return 0; sleep 5; done; return 1; }
for ROLE in roles/firebaseauth.viewer roles/datastore.user; do
  retry gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="$ROLE" --condition=None \
    || stop '권한을 주지 못했습니다. 프로젝트 소유자 계정인지 확인하세요.'
done
# 로그인 표 서명: 자기 자신에 대해서만 허용
retry gcloud iam service-accounts add-iam-policy-binding "$SA" --member="serviceAccount:$SA" \
  --role=roles/iam.serviceAccountTokenCreator --project "$PROJECT" \
  || stop '서명 권한을 주지 못했습니다. 프로젝트 소유자 계정인지 확인하세요.'

echo '4/5 로그인 서버 올리기 (몇 분 걸립니다)'
fb projects:list >/dev/null 2>&1 || npx -y firebase-tools@16 login --no-localhost
gcloud secrets describe KAKAO_CLIENT_SECRET --project "$PROJECT" >/dev/null 2>&1 \
  || gcloud secrets create KAKAO_CLIENT_SECRET --replication-policy=automatic --project "$PROJECT"
printf %s "$SECRET" | gcloud secrets versions add KAKAO_CLIENT_SECRET --data-file=- --project "$PROJECT"
unset SECRET
npm ci --prefix functions --no-audit --no-fund
fb deploy --only functions:couple-auth:unified

echo '5/5 응답 확인'
URL="https://$REGION-$PROJECT.cloudfunctions.net/unified"
ANSWER=$(curl -sS -m 40 -X POST "$URL" -H "Origin: ${CALLBACK%/home-map/app/}" -H 'Content-Type: application/json' -d '{"action":"status"}' || true)
[ "$ANSWER" = '{"reason":"reauth"}' ] || stop "서버가 예상과 다르게 답했습니다: ${ANSWER:0:200}"
echo
echo '완료. 아래 두 줄은 공개돼도 되는 값입니다. Claude에게 붙여 넣어 주세요.'
echo "server: $URL"
echo "kakaoRestKey: $REST_KEY"
