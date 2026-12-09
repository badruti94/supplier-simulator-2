import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');

if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !line.trimStart().startsWith('#')) {
      if (process.env[match[1]] === undefined) process.env[match[1]] = match[2];
    }
  }
}

const port = Number(process.env.PORT || 4010);

export const config = {
  port,
  baseUrl: (process.env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  supplierKey: process.env.SUPPLIER_KEY || 'simulator-key',
  supplierSign: process.env.SUPPLIER_SIGN || 'simulator-sign',
  autoCallback: String(process.env.AUTO_CALLBACK || 'true') !== 'false',
  callbackUrl:
    process.env.CALLBACK_URL ||
    'http://localhost:3010/orders/webhook/supplier',
  callbackDelayMs: Number(process.env.CALLBACK_DELAY_MS || 1500),
  orderStatus: process.env.ORDER_STATUS || 'success',
};
