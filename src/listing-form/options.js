// Labels and choices for the listing form (dashboard and admin share this file).

export const PURPOSE_LABELS = { sale: 'Sell', rent: 'Rent out', project: 'New project' };
export const PURPOSE_HINTS = {
  sale: 'A home, shop or plot you own: new booking or resale.',
  rent: 'Flat, house, office or shop for rent.',
  project: "A builder's new launch or under-construction project with several units.",
};
export const CATEGORY_LABELS = { residential: 'Residential', commercial: 'Commercial', land: 'Plot / Land' };
export const TYPE_LABELS = { Apartment: 'Flat / Apartment' };

// One tile per kind of property: picking it sets the category too.
export const KINDS = [
  ['residential', 'Apartment', 'Flat'], ['residential', 'Independent House', 'House'], ['residential', 'Villa', 'Villa'], ['residential', 'Builder Floor', 'Builder floor'],
  ['residential', 'Row House', 'Row house'], ['residential', 'Penthouse', 'Penthouse'], ['residential', 'Studio', 'Studio / 1 RK'], ['land', 'Residential Plot', 'Plot'],
  ['commercial', 'Shop', 'Shop'], ['commercial', 'Office', 'Office'], ['commercial', 'Showroom', 'Showroom'], ['commercial', 'Warehouse', 'Godown'],
  ['commercial', 'Co-working', 'Co-working'], ['land', 'Agricultural Land', 'Farm land'], ['land', 'Commercial Plot', 'Commercial plot'], ['land', 'Industrial Plot', 'Industrial plot'],
];

export const STATES = ['Andaman and Nicobar', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

export const PROJECT_STATUS_LABELS = {
  upcoming: 'Upcoming / pre-launch',
  under_construction: 'Under construction',
  ready: 'Ready to move',
};

// Unit types a new project can offer, by category.
export const CONFIGURATIONS = {
  residential: ['1 RK', '1 BHK', '1.5 BHK', '2 BHK', '2.5 BHK', '3 BHK', '3.5 BHK', '4 BHK', '5+ BHK', 'Villa', 'Penthouse'],
  commercial: ['Office', 'Shop', 'Showroom', 'Food court', 'Co-working'],
  land: ['Residential plot', 'Commercial plot', 'Villa plot'],
};

export const AMENITIES = [
  'Lift', 'Parking', 'Power backup', 'Security', 'CCTV', 'Gym', 'Swimming pool', 'Clubhouse', 'Garden', 'Play area',
  'Gas pipeline', 'Water supply 24x7', 'Rainwater harvesting', 'Intercom', 'Fire safety', 'Wi-Fi', 'Air conditioning',
  'Modular kitchen', 'Jogging track', 'Indoor games', 'Multipurpose hall', 'EV charging', 'Solar power', 'Senior citizen area',
];

export const AREA_UNITS = [
  { value: 'sqft', label: 'sq ft' },
  { value: 'sqm', label: 'sq m' },
  { value: 'sqyd', label: 'sq yd' },
  { value: 'acre', label: 'acre' },
];

export const STATE = {
  live: { label: 'Live', tone: 'green' },
  in_review: { label: 'In review', tone: 'amber' },
  draft: { label: 'Draft', tone: 'gray' },
  changes_requested: { label: 'Changes needed', tone: 'amber' },
  rejected: { label: 'Rejected', tone: 'red' },
  paused: { label: 'Paused', tone: 'gray' },
  sold: { label: 'Sold', tone: 'blue' },
};

// Indian number format: 85,00,000 -> ₹85 L, 1,20,00,000 -> ₹1.2 Cr.
export function inr(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '';
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(2)} L`;
  return `₹${v.toLocaleString('en-IN')}`;
}

export const priceText = (p) => {
  if (!p?.price) return 'No price';
  if (p.purpose === 'project') return p.priceMax ? `${inr(p.price)} – ${inr(p.priceMax)}` : `From ${inr(p.price)}`;
  return `${inr(p.price)}${p.purpose === 'rent' ? ' / month' : ''}`;
};

// Smaller copy (640 px box) of a stored photo, for previews.
export const thumbOf = (url) => (url && url.endsWith('.webp') ? url.replace(/\.webp$/, '-640.webp') : url);
