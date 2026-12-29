import { app } from './api';

// Razorpay's own window. Card, UPI and bank details are typed there and never
// reach this app. The result is only a hint: the server checks the payment.
let script;
const load = () => (script ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = ok;
  s.onerror = () => { script = null; s.remove(); no(new Error('The payment window could not be opened. Check your internet connection and try again.')); };
  document.head.append(s);
}));

// Resolves with the server's answer, or null when the buyer closed the window.
export async function payWithRazorpay(order, client) {
  await load();
  return new Promise((ok, no) => {
    const w = new window.Razorpay({
      key: client.key, order_id: client.orderId, amount: client.amount, currency: client.currency, name: 'HomiqueGuide', description: `${order.plan.name} package`,
      prefill: { name: order.billing.name, email: order.billing.email, contact: order.billing.phone }, theme: { color: '#6633EC' }, retry: { enabled: false },
      handler: (r) => app.post(`/orders/${order.id}/confirm`, r).then((x) => ok(x.data), no),
      modal: { ondismiss: () => ok(null) },
    });
    w.on('payment.failed', (e) => { w.close(); no(new Error(e.error?.description || 'The payment did not go through. Nothing was started.')); });
    w.open();
  });
}
