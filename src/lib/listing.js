import { SITE_URL } from './api';

export const STATE = {
  live: { label: 'Live', tone: 'green' },
  in_review: { label: 'In review', tone: 'amber' },
  draft: { label: 'Draft', tone: 'gray' },
  changes_requested: { label: 'Changes needed', tone: 'amber' },
  rejected: { label: 'Rejected', tone: 'red' },
  paused: { label: 'Paused', tone: 'gray' },
  sold: { label: 'Sold', tone: 'blue' },
};

const REGION_HOST = { India: SITE_URL, UK: SITE_URL.replace('://', '://uk.'), US: SITE_URL.replace('://', '://us.') };
export const publicUrl = (p) => `${REGION_HOST[p.region] || SITE_URL}/properties/${p.slug}`;

export const AMENITIES = [
  'Lift', 'Parking', 'Power backup', 'Security', 'CCTV', 'Gym', 'Swimming pool', 'Clubhouse', 'Garden', 'Play area',
  'Gas pipeline', 'Water supply 24x7', 'Rainwater harvesting', 'Intercom', 'Fire safety', 'Wi-Fi', 'Air conditioning', 'Modular kitchen',
];
