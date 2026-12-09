import express from 'express';
import { config } from './src/env.js';
import {
  STATUS,
  createOrder,
  findByTrx,
  list,
  markCallback,
  setStatus,
} from './src/store.js';
import { layout, listPage } from './src/pages.js';

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

/** Kunci dan tanda tangan harus sama dengan SUPPLIER_API_KEY / SUPPLIER_SIGN aplikasi. */
const cekKunci = (req, res, next) => {
  const key = req.body?.key ?? req.query?.key;
  const sign = req.body?.sign ?? req.query?.sign;

  if (key !== config.supplierKey || sign !== config.supplierSign) {
    return res.json({ result: false, message: 'Invalid API key / sign' });
  }

  return next();
};

/** Callback ke webhook supplier aplikasi (bentuknya sama seperti callback asli). */
const kirimCallback = async (order) => {
  const payload = {
    result: 'success',
    data: {
      trxid: order.trxid,
      data: order.noHp,
      service: order.service,
      status: order.status,
      note: `simulator:${order.status}`,
      price: order.price,
    },
    message: 'Transaksi sukses',
  };

  try {
    const response = await fetch(config.callbackUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const text = await response.text();

    if (response.ok) {
      markCallback(order, { delivered: true });
      console.log(
        `[callback] trxid=${order.trxid} status=${order.status} -> HTTP ${response.status}`,
      );
      return { delivered: true, statusCode: response.status, message: text.slice(0, 300) };
    }

    markCallback(order, { delivered: false, message: `HTTP ${response.status}` });
    return { delivered: false, statusCode: response.status, message: text.slice(0, 300) };
  } catch (error) {
    markCallback(order, { delivered: false, message: `${error.message}` });
    console.log(`[callback] trxid=${order.trxid} GAGAL: ${error.message}`);
    return { delivered: false, message: `${error.message}` };
  }
};

app.get('/health', (req, res) => res.json({ status: 'ok', transaksi: list().length }));

// ---------- API kembar VIP Reseller ----------

app.post('/api/prepaid', cekKunci, (req, res) => {
  const { type, service, data_no: dataNo } = req.body ?? {};

  if (type === 'order') {
    if (!service || !dataNo) {
      return res.json({ result: false, message: 'service dan data_no wajib diisi' });
    }

    const order = createOrder({ noHp: dataNo, service, price: 0 });
    console.log(
      `[order] trxid=${order.trxid} service=${service} no=${dataNo} status=${order.status}`,
    );

    if (config.autoCallback) {
      setTimeout(() => {
        kirimCallback(order).catch((error) =>
          console.log(`[callback] error: ${error.message}`),
        );
      }, config.callbackDelayMs);
    }

    return res.json({
      result: true,
      data: { trxid: order.trxid, status: order.status },
      message: 'Transaksi sukses',
    });
  }

  if (type === 'status') {
    const order = findByTrx(String(req.body?.trxid ?? ''));
    return res.json({
      data: [{ status: order ? order.status : STATUS.waiting }],
    });
  }

  if (type === 'services') {
    const brand = String(req.body?.filter_value ?? 'TELKOMSEL').toUpperCase();
    const layanan = [
      { code: 'P5', name: `${brand} 5.000`, type: 'pulsa-reguler', basic: 5800 },
      { code: 'P10', name: `${brand} 10.000`, type: 'pulsa-reguler', basic: 10500 },
      { code: 'P25', name: `${brand} 25.000`, type: 'pulsa-reguler', basic: 25223 },
      { code: 'PT10', name: `${brand} Transfer 10.000`, type: 'pulsa-transfer', basic: 11200 },
      { code: 'D1', name: `${brand} Data 1GB`, type: 'data', basic: 15000 },
      { code: 'E10', name: `${brand} E-Money 10.000`, type: 'e-money', basic: 10800 },
    ];

    return res.json({
      data: layanan.map((item) => ({
        code: item.code,
        name: item.name,
        price: { basic: item.basic, premium: item.basic + 500, special: item.basic + 1000 },
        status: 'available',
        type: item.type,
      })),
    });
  }

  return res.json({ result: false, message: `type tidak dikenal: ${type}` });
});

// ---------- Kendali (khusus pengujian) ----------

app.post('/control/:trxid/status/:status', (req, res) => {
  const { trxid, status } = req.params;
  const order = setStatus(trxid, status);
  if (!order) return res.status(404).send(layout('Tidak ada', '<p class="lead">trxid tidak dikenal.</p>'));

  console.log(`[control] trxid=${trxid} status=${status}`);
  return res.redirect('/');
});

app.post('/control/:trxid/callback', async (req, res) => {
  const order = findByTrx(req.params.trxid);
  if (!order) return res.status(404).send(layout('Tidak ada', '<p class="lead">trxid tidak dikenal.</p>'));

  const hasil = await kirimCallback(order);
  return res.redirect(
    `/?info=${encodeURIComponent(hasil.delivered ? 'callback terkirim' : `callback gagal: ${hasil.message}`)}`,
  );
});

app.get('/api/transactions', (req, res) => res.json({ data: list() }));

app.get('/', (req, res) => res.send(listPage(list(), String(req.query.info ?? ''))));

app.use((req, res) => res.status(404).json({ message: 'Tidak ditemukan' }));

app.listen(config.port, () => {
  console.log(`[supplier-simulator] jalan di ${config.baseUrl}`);
  console.log(`[supplier-simulator] callback -> ${config.callbackUrl} (otomatis: ${config.autoCallback})`);
  console.log(`[supplier-simulator] status order: ${config.orderStatus}`);
});
