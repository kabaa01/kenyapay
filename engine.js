/* Bill calculator. Pat enters a KSh bill; we recommend sending the USD equivalent of bill x buffer (1.3). */
(function (root) {
  const CFG = { mid: 129.8, buffer: 1.3, min: 20, max: 10000,
    est: { fixed: 0.5, pct: 0.02 } }; // only used to estimate what actually lands (never shown as fees)
  const bad = (code, msg) => ({ ok: false, code, msg });
  const usdFor = (bill, c) => Math.ceil(bill * c.buffer / c.mid * 100 - 1e-9);          // cents
  const landed = (cents, c) => Math.floor((cents - Math.round(c.est.fixed * 100) - Math.round(cents * c.est.pct)) / 100 * c.mid + 1e-9);

  function quote(o, cfg) {
    const c = Object.assign({}, CFG, cfg || {});
    if (!o || !Number.isFinite(o.value) || o.value <= 0) return bad('invalid', 'Enter an amount');
    let cents, bill;
    if (o.mode === 'send') { cents = Math.round(o.value * 100); bill = Math.floor(cents / 100 * c.mid / c.buffer + 1e-9); }
    else { bill = Math.round(o.value); cents = usdFor(bill, c); }
    if (cents < c.min * 100) return bad('min', 'Minimum is $' + c.min);
    if (cents > c.max * 100) return bad('max', 'Maximum is $' + c.max.toLocaleString('en-US'));
    return { ok: true, bill, send: cents / 100, target: Math.round(bill * c.buffer), lands: landed(cents, c) };
  }
  function parseAmount(s) {
    s = String(s == null ? '' : s).replace(/[,\s$]|KSh|USD/gi, '');
    return /^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(s) ? parseFloat(s) : NaN;
  }
  const api = { CFG, quote, parseAmount };
  if (typeof module !== 'undefined') module.exports = api; else root.KP = api;
})(typeof self !== 'undefined' ? self : globalThis);
