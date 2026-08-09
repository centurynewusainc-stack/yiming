const PRODUCTS = Object.freeze([
  { id: 'free', name: '免费体验', type: 'free', currency: 'CNY', amountMinor: 0, interval: null, features: [{ feature: 'simple_report', quantity: 1, period: 'day' }] },
  { id: 'deep_report_once', name: '深度报告', type: 'one_time', currency: 'CNY', amountMinor: 1990, interval: null, features: [{ feature: 'deep_report', quantity: 1, period: 'lifetime' }] },
  { id: 'premium_monthly', name: '月度会员', type: 'subscription', currency: 'CNY', amountMinor: 3900, interval: 'month', features: [{ feature: 'deep_report', quantity: 20, period: 'billing_cycle' }, { feature: 'advisor_workspace', quantity: null, period: 'billing_cycle' }, { feature: 'time_cards', quantity: null, period: 'billing_cycle' }] },
]);
const getProduct = (id) => PRODUCTS.find((item) => item.id === id) || null;
module.exports = { PRODUCTS, getProduct };
