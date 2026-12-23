#!/usr/bin/env bash
set -euo pipefail
# Only query the public Pages site. Never send the CI token to Pages.
base=$(gh api "repos/$GITHUB_REPOSITORY/pages" --jq '.html_url')
[[ "$base" == https://*.github.io/* ]] || exit 1
base=${base%/}
verify_data() {
  local path
  for path in app/nat/index.json app/nat/[0-9]*.json app/nat/v[0-9]*.json app/nat/u*.json app/nat/offi.json app/nat/o[0-9]*.json; do
    [[ -e "$path" ]] || continue
    curl -fsS --max-time 15 "$base/$path?build=$GITHUB_RUN_ID-$1" | cmp -s "$path" - || return 1
  done
}
if ! verify_data 0; then
  gh api --method POST "repos/$GITHUB_REPOSITORY/pages/builds" --silent
  for i in 1 2 3 4 5 6; do
    sleep 15
    if verify_data "$i"; then break; fi
    if [[ "$i" == 6 ]]; then
      echo '::error::저장소에 저장됐지만 운영 주소에서 전국 자료가 일치하지 않습니다.'
      exit 1
    fi
  done
fi
echo '운영 주소에서 인덱스와 17개 지역 자료 일치 확인' >> "$GITHUB_STEP_SUMMARY"
