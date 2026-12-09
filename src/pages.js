const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const layout = (judul, isi) => `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(judul)} — supplier-simulator</title>
<style>
  :root { color-scheme: dark; }
  body { font-family: system-ui, sans-serif; background:#0f1115; color:#e6e6e6; margin:0; padding:24px; }
  h1 { font-size:20px; margin:0 0 4px; }
  p.lead { color:#9aa4b2; margin:0 0 20px; }
  table { border-collapse: collapse; width:100%; font-size:13px; }
  th, td { border-bottom:1px solid #242a33; padding:8px 10px; text-align:left; vertical-align:top; }
  th { color:#9aa4b2; font-weight:600; }
  code { background:#171b22; padding:1px 5px; border-radius:4px; }
  .ok { color:#4ade80; } .warn { color:#fbbf24; } .bad { color:#f87171; }
  form { display:inline; }
  button { background:#242a33; color:#e6e6e6; border:1px solid #333b47; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:12px; }
  button:hover { background:#2f3742; }
  .kosong { color:#9aa4b2; padding:16px 0; }
</style>
</head>
<body>
<h1>${esc(judul)}</h1>
${isi}
</body>
</html>`;

const warnaStatus = (status) =>
  status === 'success' ? 'ok' : status === 'failed' ? 'bad' : 'warn';

export const listPage = (orders, info = '') => {
  const baris = orders
    .map(
      (o) => `<tr>
  <td><code>${esc(o.trxid)}</code></td>
  <td>${esc(o.noHp)}</td>
  <td>${esc(o.service)}</td>
  <td class="${warnaStatus(o.status)}">${esc(o.status)}</td>
  <td>${o.callbackDeliveredAt ? `<span class="ok">terkirim</span>` : o.callbackError ? `<span class="bad">${esc(o.callbackError)}</span>` : '<span class="warn">belum</span>'}</td>
  <td>
    <form method="post" action="/control/${esc(o.trxid)}/status/success"><button>success</button></form>
    <form method="post" action="/control/${esc(o.trxid)}/status/waiting"><button>waiting</button></form>
    <form method="post" action="/control/${esc(o.trxid)}/status/failed"><button>failed</button></form>
    <form method="post" action="/control/${esc(o.trxid)}/callback"><button>kirim callback</button></form>
  </td>
</tr>`,
    )
    .join('\n');

  return layout(
    'Transaksi supplier (palsu)',
    `<p class="lead">Semua data di memori saja. Tidak ada pulsa yang benar-benar dibeli.${info ? ` <span class="ok">${esc(info)}</span>` : ''}</p>
<table>
  <thead><tr><th>trxid</th><th>no. HP</th><th>service</th><th>status</th><th>callback ke aplikasi</th><th>aksi</th></tr></thead>
  <tbody>${baris || '<tr><td colspan="6" class="kosong">Belum ada transaksi.</td></tr>'}</tbody>
</table>`,
  );
};
