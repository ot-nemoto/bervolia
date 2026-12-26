#!/usr/bin/env bash
# ゲームのデータ(data/ と site/data/)を Cloudflare R2 とやり取りする。andarigo の r2-state と同じ考え方。
#   state.sh get … R2 の最新で手元を置き換える。R2 にまだなく、手元(Git)にデータがあれば、それを引っ越しの元にする
#   state.sh put … 進んでいれば、控え(snapshots/)を残してから最新を置き換える
# S3 互換 API のキーは API トークンから作る(Access Key ID はトークンの ID、Secret Access Key は値の SHA-256)
set -euo pipefail
mode=$1 tmp=${RUNNER_TEMP:-/tmp} bucket=${BUCKET:-bervolia-state}
api=${CF_API:-https://api.cloudflare.com/client/v4} s3base=${R2_ENDPOINT:-https://$CLOUDFLARE_ACCOUNT_ID.r2.cloudflarestorage.com}/$bucket
mark=$tmp/state-etag before=$tmp/state-before
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
fail() { echo "::error::$1(HTTP $2): $(head -c 300 "$work/body" 2>/dev/null || true)"; exit 1; }
cf() { curl -sS -o "$work/body" -w '%{http_code}' -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H 'Content-Type: application/json' "$@" || true; }
key=''
for u in "$api/user/tokens/verify" "$api/accounts/$CLOUDFLARE_ACCOUNT_ID/tokens/verify"; do
  code=$(cf "$u"); key=$(jq -r '.result.id // empty' "$work/body" 2>/dev/null || true); [ -z "$key" ] || break
done
[ -n "$key" ] || fail "Cloudflare の API トークンを確かめられません" "$code"
secret=$(printf %s "$CLOUDFLARE_API_TOKEN" | sha256sum | cut -d' ' -f1)
[ -z "${GITHUB_ACTIONS:-}" ] || echo "::add-mask::$secret"
printf 'user = "%s:%s"\n' "$key" "$secret" > "$work/curl.conf"
s3() { : > "$work/body"; : > "$work/head"; curl -sS -K "$work/curl.conf" --aws-sigv4 'aws:amz:auto:s3' -o "$work/body" -D "$work/head" -w '%{http_code}' "$@" || true; }
empty=$(sha256sum < /dev/null | cut -d' ' -f1)
sum() { if [ -f data/state.json ]; then sha256sum data/state.json | cut -d' ' -f1; fi; }

case $mode in
  get)
    code=$(cf "$api/accounts/$CLOUDFLARE_ACCOUNT_ID/r2/buckets/$bucket")
    if [ "$code" = 404 ]; then
      echo "R2 のバケット $bucket を作ります"
      code=$(cf -X POST "$api/accounts/$CLOUDFLARE_ACCOUNT_ID/r2/buckets" -d "{\"name\":\"$bucket\"}")
    fi
    [ "$code" = 200 ] || fail "R2 のバケットを使えません" "$code"
    code=$(s3 -H "x-amz-content-sha256: $empty" "$s3base/latest.tar.gz")
    if [ "$code" = 200 ]; then
      mv "$work/body" "$work/state.tar.gz"; tar -tzf "$work/state.tar.gz" > /dev/null
      rm -rf data site/data; tar -xzf "$work/state.tar.gz"
      grep -i '^etag:' "$work/head" | head -1 | cut -d' ' -f2- | tr -d '\r' > "$mark"
      sum > "$before"; echo "R2 から取得しました"
    elif [ "$code" = 404 ] && [ -s data/state.json ]; then
      echo new > "$mark"; : > "$before"; echo "R2 にデータがないので、Git のデータを引っ越します"
    elif [ "$code" = 404 ]; then
      echo "::error::R2 に latest.tar.gz がありません。最初からやり直さないように止めます。snapshots/ から戻してください"; exit 1
    else fail "R2 から取得できません" "$code"; fi ;;
  put)
    if [ "$(sum)" = "$(cat "$before")" ]; then echo "進んでいないので、保存しません"; exit 0; fi
    f=$work/state.tar.gz; tar -czf "$f" data site/data; hash=$(sha256sum "$f" | cut -d' ' -f1)
    snap="snapshots/$(jq -r .last data/state.json)-$(TZ=Asia/Tokyo date +%Y%m%dT%H%M%S).tar.gz"
    code=$(s3 -T "$f" -H "x-amz-content-sha256: $hash" -H 'If-None-Match: *' "$s3base/$snap"); [ "$code" = 200 ] || fail "控えを保存できません" "$code"
    if [ "$(cat "$mark")" = new ]; then cond='If-None-Match: *'; else cond="If-Match: $(cat "$mark")"; fi
    code=$(s3 -T "$f" -H "x-amz-content-sha256: $hash" -H "$cond" "$s3base/latest.tar.gz"); [ "$code" = 200 ] || fail "最新を保存できません(412 は、別の実行が先に更新したとき)" "$code"
    echo "R2 に保存しました: latest.tar.gz、$snap" ;;
  *) echo "get か put を指定してください"; exit 1 ;;
esac
