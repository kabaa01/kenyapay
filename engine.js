/* KenyaPay quote engine — pure functions, no DOM. Operator tunes CFG; customers never see cost/margin fields. */
(function (root) {
  const CFG = {
    mid: 130.16,        // reference USD/KES (refreshed live when online)
    fxSpread: 0.015,    // built into the customer rate
    feePct: 0.03, minFee: 2.99, // visible service fee
    cardPct: 0.038,     // internal: card acquiring cost
    minUSD: 5, maxKES: 500000, perTx: 250000 // M-PESA: 250k per transfer, 500k per day
  };
  const bad = (code, msg) => ({ ok: false, code, msg });
  const rateOf = c => Math.floor(c.mid * (1 - c.fxSpread) * 100) / 100;

  function quote(o, cfg) {
    const c = Object.assign({}, CFG, cfg || {});
    const rate = rateOf(c);
    let cents, kes;
    if (!o || !Number.isFinite(o.value) || o.value <= 0) return bad('invalid', 'Enter an amount');
    if (o.mode === 'receive') {
      kes = Math.round(o.value);
      cents = Math.ceil(kes / rate * 100 - 1e-9);
      while (Math.floor(cents / 100 * rate + 1e-9) < kes) cents++;
    } else {
      cents = Math.round(o.value * 100);
      kes = Math.floor(cents / 100 * rate + 1e-9);
    }
    if (cents < c.minUSD * 100) return bad('min', 'Minimum is $' + c.minUSD);
    if (kes > c.maxKES) return bad('max', 'Maximum is KSh ' + c.maxKES.toLocaleString('en-US') + ' per order');
    const fee = Math.max(Math.round(c.minFee * 100), Math.round(cents * c.feePct));
    const n = Math.ceil(kes / c.perTx), base = Math.floor(kes / n);
    const parts = Array.from({ length: n }, (_, i) => base + (i === 0 ? kes - base * n : 0));
    const total = cents + fee;
    return { ok: true, rate, send: cents / 100, fee: fee / 100, total: total / 100, kes, parts,
      _internal: { margin: total / 100 * (1 - c.cardPct) - kes / c.mid } };
  }

  function parseAmount(s) {
    s = String(s == null ? '' : s).replace(/[,\s$]|KSh|USD/gi, '');
    return /^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(s) ? parseFloat(s) : NaN;
  }

  function normalizePhone(s) {
    const d = String(s || '').replace(/[\s\-().]/g, '');
    const m = d.match(/^(?:\+?254|0)?0?([71]\d{8})$/);
    if (!m || /[^\d+]/.test(d)) return { ok: false };
    const n = m[1];
    return { ok: true, e164: '+254' + n, local: '0' + n,
      display: '+254 ' + n.slice(0, 3) + ' ' + n.slice(3, 6) + ' ' + n.slice(6) };
  }

  const validName = s => { s = String(s || '').trim().replace(/\s+/g, ' ');
    return /^[\p{L}][\p{L} .'\-]{1,59}$/u.test(s) ? s : null; };

  function reference() {
    const b = new Uint8Array(6); (root.crypto || require('crypto').webcrypto).getRandomValues(b);
    return 'KP-' + Array.from(b, x => (x % 36).toString(36)).join('').toUpperCase();
  }

  const api = { CFG, quote, parseAmount, normalizePhone, validName, reference };
  if (typeof module !== 'undefined') module.exports = api; else root.KP = api;
})(typeof self !== 'undefined' ? self : globalThis);
