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

// Resolves with the server's answer. Throws with a message for the buyer when the
// payment failed, the window was closed, or the answer could not be read.
export async function payWithRazorpay(order, client) {
  await load();
  return new Promise((ok, no) => {
    let over = false; // the window also reports "closed" after a payment or a failure
    const w = new window.Razorpay({
      key: client.key, order_id: client.orderId, amount: client.amount, currency: client.currency, name: 'HomiqueGuide', description: `${order.plan.name} package`,
      prefill: { name: order.billing.name, email: order.billing.email, contact: order.billing.phone }, theme: { color: '#6633EC' }, retry: { enabled: false },
      handler: (r) => {
        over = true;
        app.post(`/orders/${order.id}/confirm`, r).then((x) => ok(x.data), () => no(new Error('Your payment reached Razorpay, but we could not confirm it yet. Do not pay again. We keep checking and your package starts by itself.')));
      },
      modal: { confirm_close: true, ondismiss: () => { if (!over) no(new Error('You closed the payment window before the payment was finished. If money has left your account, do not pay again: press “Check payment”.')); } },
    });
    w.on('payment.failed', (e) => { over = true; no(new Error(`The payment did not go through. ${e.error?.description || 'Nothing was started.'}`)); w.close(); });
    w.open();
  });
}
