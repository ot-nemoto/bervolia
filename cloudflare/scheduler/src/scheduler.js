// 日報の更新(daily.yml)を workflow_dispatch で動かす。GitHub Actions の schedule は開始が遅れるので、Cloudflare の Cron Trigger から動かす。
// トークンの期限が近いと token-expiry.yml を動かし、「トークンを作り直す」Issue を作らせる(トークンに Issues の権限を持たせないため)。
// 動かすゲームのブランチ(本番を先に)と、期限の知らせを動かすブランチ
export const GAMES = ["master", "develop"];
export const DEFAULT_REF = "develop";
export const DAILY = "daily.yml";
export const EXPIRY = "token-expiry.yml";
export const WARN_DAYS = 30;

// 応答ヘッダー GitHub-Authentication-Token-Expiration(例: "2027-11-29 07:17:00 UTC" / "2027-11-29 07:17:00 +0900")
const EXPIRATION = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) (UTC|[+-]\d{2}:?\d{2})$/;

/** 期限の文字列を Date に。読めなければ null。 */
export function parseExpiration(value) {
  const match = EXPIRATION.exec((value ?? "").trim());
  if (!match) return null;
  const [, day, time, zone] = match;
  const date = new Date(`${day}T${time}${zone === "UTC" ? "Z" : zone.replace(/^([+-]\d{2}):?(\d{2})$/, "$1:$2")}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 期限までの残りの日数(切り捨て。過ぎていれば負)。 */
export const daysLeft = (expiration, now) => Math.floor((expiration.getTime() - now.getTime()) / 864e5);

/** ワークフローを動かす。成功したかと、応答に付いたトークンの期限を返す。 */
async function dispatch(env, workflow, ref, inputs) {
  const response = await fetch(`https://api.github.com/repos/${env.REPOSITORY}/actions/workflows/${workflow}/dispatches`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "bervolia-scheduler",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify(inputs ? { ref, inputs } : { ref }),
  });
  const expiration = response.headers.get("github-authentication-token-expiration");
  if (response.ok) {
    console.log(`${workflow}(${ref})を動かしました`);
    return { error: null, expiration };
  }
  const text = (await response.text()).replace(/\s+/g, " ").trim().slice(0, 300);
  const error = new Error(`${workflow}(${ref})を動かせませんでした: HTTP ${response.status} ${text}`);
  console.error(error.message);
  return { error, expiration };
}

/** 日報を更新し、トークンの期限を確かめる。失敗があれば最後に例外を投げる(Worker の失敗として記録される)。 */
export async function run(env, now = new Date()) {
  if (!env.GITHUB_TOKEN) throw new Error("Secret の GITHUB_TOKEN がありません。README の「Cloudflareの設定」を見てください");
  const errors = [];
  let expiration = null;
  // 片方が失敗しても、もう片方は動かす。期限は失敗した応答からも読む
  for (const ref of GAMES) {
    const daily = await dispatch(env, DAILY, ref);
    if (daily.error) errors.push(daily.error);
    expiration = daily.expiration ?? expiration;
  }

  const expires = parseExpiration(expiration);
  if (expires) {
    const days = daysLeft(expires, now);
    console.log(`トークンの期限: ${expiration}(残り ${days} 日)`);
    if (days < WARN_DAYS) {
      const result = await dispatch(env, EXPIRY, DEFAULT_REF, { days: String(days), expires: expiration });
      if (result.error) errors.push(result.error);
    }
  } else if (expiration) {
    console.warn(`トークンの期限を読めませんでした: ${expiration}`);
  }
  if (errors.length) throw new AggregateError(errors, errors.map((e) => e.message).join(" / "));
}
