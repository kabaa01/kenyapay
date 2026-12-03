/* KES calculator engine. Estimates only: costs are folded into one all-in rate; operator tunes CFG. */
(function (root) {
  const CFG = { mid: 129.8, fixed: 0.5, pct: 0.02, min: 20, max: 10000 }; // conservative cost assumptions
  const bad = (code, msg) => ({ ok: false, code, msg });
  const cost = (cents, c) => Math.round(c.fixed * 100) + Math.round(cents * c.pct);
  const kesFor = (cents, c) => Math.floor((cents - cost(cents, c)) / 100 * c.mid + 1e-9);

  function quote(o, cfg) {
    const c = Object.assign({}, CFG, cfg || {});
    if (!o || !Number.isFinite(o.value) || o.value <= 0) return bad('invalid', 'Enter an amount');
    let cents;
    if (o.mode === 'receive') {
      const kes = Math.round(o.value);
      cents = Math.ceil((kes / c.mid + c.fixed) / (1 - c.pct) * 100);
      while (kesFor(cents, c) < kes) cents++;
    } else cents = Math.round(o.value * 100);
    if (cents < c.min * 100) return bad('min', 'Minimum is $' + c.min);
    if (cents > c.max * 100) return bad('max', 'Maximum is $' + c.max.toLocaleString('en-US'));
    const kes = kesFor(cents, c);
    return { ok: true, send: cents / 100, kes, rate: Math.floor(kes / cents * 10000) / 100,
      _cost: cost(cents, c) / 100 };
  }

  function parseAmount(s) {
    s = String(s == null ? '' : s).replace(/[,\s$]|KSh|USD/gi, '');
    return /^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(s) ? parseFloat(s) : NaN;
  }
  const api = { CFG, quote, parseAmount };
  if (typeof module !== 'undefined') module.exports = api; else root.KP = api;
})(typeof self !== 'undefined' ? self : globalThis);
