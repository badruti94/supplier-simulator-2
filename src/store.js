import { config } from './env.js';

export const STATUS = {
  success: 'success',
  waiting: 'waiting',
  failed: 'failed',
};

/** Semua transaksi palsu disimpan di memori (restart = kosong). */
const orders = [];
let counter = 0;

export function createOrder({ noHp, service, price }) {
  counter += 1;
  const trxid = `SIM${Date.now().toString().slice(-9)}${String(counter).padStart(2, '0')}`;

  const order = {
    trxid,
    noHp,
    service,
    price,
    status: config.orderStatus,
    createdAt: new Date().toISOString(),
    callbackAttempts: 0,
    callbackDeliveredAt: undefined,
    callbackError: undefined,
  };

  orders.unshift(order);
  return order;
}

export function findByTrx(trxid) {
  return orders.find((order) => order.trxid === trxid);
}

export function list() {
  return orders;
}

export function setStatus(trxid, status) {
  const order = findByTrx(trxid);
  if (order) order.status = status;
  return order;
}

export function markCallback(order, hasil) {
  order.callbackAttempts += 1;
  if (hasil.delivered) {
    order.callbackDeliveredAt = new Date().toISOString();
    order.callbackError = undefined;
  } else {
    order.callbackError = hasil.message;
  }
}
