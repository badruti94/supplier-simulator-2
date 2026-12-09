# supplier-simulator

Tiruan API supplier pulsa (bentuknya mengikuti VIP Reseller, `POST /api/prepaid`) untuk menguji
alur order sampai pengiriman produk **tanpa membeli pulsa sungguhan**.

Kembaran dari `payment-simulator`: aplikasi tetap memakai kontrak aslinya, hanya alamatnya
diarahkan ke simulator ini saat diuji.

## Menjalankan

```bash
npm install
npm start          # default http://localhost:4010
```

## Kunci

`SUPPLIER_KEY` dan `SUPPLIER_SIGN` di `.env` harus sama dengan `SUPPLIER_API_KEY` dan
`SUPPLIER_SIGN` milik aplikasi yang diuji. Kalau tidak sama, simulator menjawab
`{ "result": false, "message": "Invalid API key / sign" }`.

## Endpoint yang ditiru

`POST /api/prepaid` (form-urlencoded), dengan `key` + `sign`:

| type | field | jawaban |
|------|-------|---------|
| `order` | `service`, `data_no` | `{ result: true, data: { trxid, status }, message }` |
| `status` | `trxid` | `{ data: [ { status } ] }` |
| `services` | `filter_type=brand`, `filter_value` | `{ data: [ { code, name, price{basic,premium,special}, status, type } ] }` |

Setelah `order` berhasil, simulator (kalau `AUTO_CALLBACK=true`) mengirim callback ke
`CALLBACK_URL` — bentuknya seperti callback supplier asli:

```json
{ "result": "success",
  "data": { "trxid": "...", "data": "08...", "service": "P25", "status": "success", "note": "...", "price": 0 },
  "message": "Transaksi sukses" }
```

## Halaman kendali

`GET /` menampilkan semua transaksi palsu, dengan tombol untuk mengubah status
(success/waiting/failed) dan mengirim ulang callback. Berguna untuk menguji
`POST /orders/webhook/supplier` dan event socket yang mengikutinya.

## Catatan

- Semua data hanya di memori; restart = daftar kosong.
- Harga di `services` hanya contoh; `amount` yang dipakai aplikasi tetap yang dikirim FE.
- Tidak ada permintaan keluar selain callback ke aplikasi sendiri.
