#!/usr/bin/env bash
# site/ を Cloudflare Pages に送る。プロジェクトがなければ作る。設定前は、知らせるだけで終わる。
set -euo pipefail
: "${GAME:?GAME に master(本番)か develop(開発)を指定してください}"
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  echo "::warning::CLOUDFLARE_API_TOKEN(Secret)と CLOUDFLARE_ACCOUNT_ID(Variable)が未設定なので、ページは更新していません"
  exit 0
fi
test -s site/index.html && test -s site/data/index.json
api="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects"
body=$(mktemp)
trap 'rm -f "$body"' EXIT
call() { curl -sS -o "$body" -w '%{http_code}' -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' "$@"; }
code=$(call "$api/$PROJECT")
if [ "$code" = 404 ]; then
  echo "Pages のプロジェクト $PROJECT を作ります"
  code=$(call -X POST "$api" -d "{\"name\":\"$PROJECT\",\"production_branch\":\"master\"}")
fi
if [ "$code" != 200 ]; then
  echo "::error::Cloudflare Pages のプロジェクトを使えません(HTTP $code): $(jq -c '.errors // empty' "$body" 2>/dev/null || true)"
  exit 1
fi
if [ "$(jq -r .result.production_branch "$body")" != master ]; then
  echo "Pages の本番ブランチを master にします"
  code=$(call -X PATCH "$api/$PROJECT" -d '{"production_branch":"master"}')
  [ "$code" = 200 ] || { echo "::error::Pages の本番ブランチを変えられません(HTTP $code)"; exit 1; }
fi
host=$(jq -r .result.subdomain "$body")
if [ "$GAME" = develop ]; then host=develop.$host; fi
url="https://$host/"
npx --yes wrangler@4.168.0 pages deploy site --project-name "$PROJECT" --branch "$GAME" --commit-hash "$(git rev-parse HEAD)" --commit-message "daily"
echo "ページ: $url"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then echo "ページ: $url" >> "$GITHUB_STEP_SUMMARY"; fi
