// 国旗の絵(30×20)。外国籍の選手の名前の横に出す。小さくても見えるように、紋章は簡単にしている
// 国の名前は、選手の nat(src/cast.js・src/people.js)と同じ。国を足したら、ここにも足す(test/pages.js で確かめている)
const FLAG = {
  'ドイツ': '<path fill="#000" d="M0 0h30v6.72H0z"/><path fill="#d00" d="M0 6.67h30v6.72H0z"/><path fill="#ffce00" d="M0 13.33h30v6.72H0z"/>',
  'ポーランド': '<path fill="#fff" d="M0 0h30v10.05H0z"/><path fill="#dc143c" d="M0 10h30v10.05H0z"/>',
  'オランダ': '<path fill="#ae1c28" d="M0 0h30v6.72H0z"/><path fill="#fff" d="M0 6.67h30v6.72H0z"/><path fill="#21468b" d="M0 13.33h30v6.72H0z"/>',
  'タイ': '<path fill="#a51931" d="M0 0h30v3.38H0z"/><path fill="#f4f5f8" d="M0 3.33h30v3.38H0z"/><path fill="#2d2a4a" d="M0 6.67h30v6.72H0z"/><path fill="#f4f5f8" d="M0 13.33h30v3.38H0z"/><path fill="#a51931" d="M0 16.67h30v3.38H0z"/>',
  'イタリア': '<path fill="#009246" d="M0 0h10v20H0z"/><path fill="#fff" d="M10 0h10v20H10z"/><path fill="#ce2b37" d="M20 0h10v20H20z"/>',
  'セネガル': '<path fill="#00853f" d="M0 0h10v20H0z"/><path fill="#fdef42" d="M10 0h10v20H10z"/><path fill="#e31b23" d="M20 0h10v20H20z"/><path fill="#00853f" d="M15.00 6.00L15.90 8.76L18.80 8.76L16.45 10.47L17.35 13.24L15.00 11.53L12.65 13.24L13.55 10.47L11.20 8.76L14.10 8.76z"/>',
  'メキシコ': '<path fill="#006847" d="M0 0h10v20H0z"/><path fill="#fff" d="M10 0h10v20H10z"/><path fill="#ce1126" d="M20 0h10v20H20z"/><path fill="none" stroke="#5f8f3e" stroke-width="1.3" d="M11.8 10.5a3.3 3.3 0 0 0 6.4 0"/><path fill="#8a5a2b" d="M13 7.2l2.4-1 1.8 1.3-.6 3.6-1.8 1.5-1.6-1.8z"/>',
  'スウェーデン': '<path fill="#006aa7" d="M0 0h30v20H0z"/><path fill="#fecc00" d="M9 0h4v20H9zM0 8h30v4H0z"/>',
  'トルコ': '<path fill="#e30a17" d="M0 0h30v20H0z"/><circle cx="10.5" cy="10" r="5" fill="#fff"/><circle cx="11.8" cy="10" r="4" fill="#e30a17"/><path fill="#fff" d="M14.60 10.00L16.40 9.42L16.40 7.53L17.51 9.06L19.30 8.47L18.19 10.00L19.30 11.53L17.51 10.94L16.40 12.47L16.40 10.58z"/>',
  'ブラジル': '<path fill="#009b3a" d="M0 0h30v20H0z"/><path fill="#fedf00" d="M15 2l12 8-12 8L3 10z"/><circle cx="15" cy="10" r="4.4" fill="#002776"/><path fill="none" stroke="#fff" stroke-width=".9" d="M10.8 9.2q4.6-.8 8.2 2.4"/>',
  'ジャマイカ': '<path fill="#000" d="M0 0h30v20H0z"/><path fill="#009b3a" d="M0 0h30L15 10zM0 20h30L15 10z"/><path stroke="#fed100" stroke-width="3.4" d="M0 0l30 20M30 0L0 20"/>',
  'フィリピン': '<path fill="#0038a8" d="M0 0h30v10H0z"/><path fill="#ce1126" d="M0 10h30v10H0z"/><path fill="#fff" d="M0 0l17 10L0 20z"/><circle cx="5.8" cy="10" r="2.5" fill="#fcd116"/>',
  'カナダ': '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#d80621" d="M0 0h7.5v20H0zM22.5 0H30v20h-7.5zM15 3.5l1.3 2.4 1.5-.7-.6 3.4 1.7-1.7.4 1 2-.3-.8 2 .8.6-3.4 2.6.3 1.2-2.9-.4v3h-.6v-3l-2.9.4.3-1.2-3.4-2.6.8-.6-.8-2 2 .3.4-1 1.7 1.7-.6-3.4 1.5.7z"/>',
  'アメリカ': '<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#b22234" stroke-width="1.54" d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30"/><path fill="#3c3b6e" d="M0 0h13v10.77H0z"/><path stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="0 2.6" d="M1.4 2h11M2.7 4.2h9M1.4 6.4h11M2.7 8.6h9"/>',
  'セルビア': '<path fill="#c6363c" d="M0 0h30v6.72H0z"/><path fill="#0c4076" d="M0 6.67h30v6.72H0z"/><path fill="#fff" d="M0 13.33h30v6.72H0z"/><path fill="#c6363c" stroke="#fff" stroke-width=".7" d="M7 6h6v5.5q0 2.6-3 3.8-3-1.2-3-3.8z"/><path stroke="#fff" stroke-width="1" d="M10 7.2v6.4M7.8 10h4.4"/><path fill="#edb92e" d="M7.6 5.4l-.4-2.4 1.6 1L10 2.4 11.2 4l1.6-1-.4 2.4z"/>',
  'スペイン': '<path fill="#aa151b" d="M0 0h30v20H0z"/><path fill="#f1bf00" d="M0 5h30v10H0z"/><path fill="#aa151b" d="M7.4 8h3.6v2.6q0 1.6-1.8 2.2-1.8-.6-1.8-2.2z"/>',
  'アイルランド': '<path fill="#169b62" d="M0 0h10v20H0z"/><path fill="#fff" d="M10 0h10v20H10z"/><path fill="#ff883e" d="M20 0h10v20H20z"/>',
  'ドミニカ共和国': '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#002d62" d="M0 0h13v8H0zM17 12h13v8H17z"/><path fill="#ce1126" d="M17 0h13v8H17zM0 12h13v8H0z"/><path fill="#3a7d44" d="M13.4 8.6h3.2v1.6q0 1.2-1.6 1.8-1.6-.6-1.6-1.8z"/>'
};
