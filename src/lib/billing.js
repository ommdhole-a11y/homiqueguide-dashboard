export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const SUB_TONE = { active: 'green', waiting: 'blue', pending: 'amber', rejected: 'red', refund_due: 'amber', refunded: 'blue', expired: 'gray' };
export const SUB_LABEL = { active: 'Active', waiting: 'Waiting to start', pending: 'Payment being checked', rejected: 'Not confirmed', refund_due: 'Refund due', refunded: 'Refunded', expired: 'Ended' };
export const ORDER_TONE = { created: 'amber', checking: 'blue', paid: 'green', failed: 'red', expired: 'gray', cancelled: 'gray', partially_refunded: 'amber', refunded: 'blue' };
export const ORDER_LABEL = { created: 'Not paid', checking: 'Payment being checked', paid: 'Paid', failed: 'Payment failed', expired: 'Expired', cancelled: 'Cancelled', partially_refunded: 'Partly refunded', refunded: 'Refunded' };
export const PROMO_LABEL = { featured: 'Featured place', badge: 'Featured badge', priority: 'Priority support', campaign: 'Campaign', social: 'Social media post' };
// Owner packages are for one property, so the price per day says most.
export const perDay = (p) => (p.audience === 'owner' && p.price > 0 ? ` · ${rupees(Math.round(p.price / p.durationDays))} per day` : '');
export const AUDIENCE_PAGE = { owner: 'property-owners', agent: 'brokers-agents', developer: 'builders-developers' };
// Never put names, numbers or order details in an analytics event.
export const gstNote = (p) => (p.price > 0 ? (p.gstRate > 0 ? (p.gstInclusive ? 'GST included' : `plus ${p.gstRate}% GST`) : 'final price') : '');
