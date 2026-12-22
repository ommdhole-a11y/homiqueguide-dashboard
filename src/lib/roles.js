import { Home, KeyRound, Building, UserRound, BadgeCheck, Building2, HardHat, Handshake } from 'lucide-react';

// Labels and short descriptions for every account type the API accepts.
export const ACCOUNT_TYPES = [
  { key: 'buyer', label: 'Buyer', text: 'Find and shortlist homes to buy', Icon: Home },
  { key: 'tenant', label: 'Tenant', text: 'Find a home or space to rent', Icon: KeyRound },
  { key: 'owner', label: 'Owner / Seller', text: 'Sell or rent out your property', Icon: Building },
  { key: 'agent', label: 'Agent', text: 'Manage listings, leads and clients', Icon: UserRound },
  { key: 'broker', label: 'Broker', text: 'Independent property broker', Icon: BadgeCheck },
  { key: 'agency', label: 'Agency', text: 'Brokerage firm with a team', Icon: Building2, company: true },
  { key: 'developer', label: 'Builder / Developer', text: 'Projects, inventory and sales', Icon: HardHat, company: true },
  { key: 'channel_partner', label: 'Channel Partner', text: 'Register leads for developer projects', Icon: Handshake },
];

export const roleLabel = (key) => ACCOUNT_TYPES.find((t) => t.key === key)?.label || 'Member';

export const LISTING_ROLES = ['owner', 'agent', 'broker', 'agency', 'developer'];
export const SEEKER_ROLES = ['buyer', 'tenant'];

// Which dashboard sections a role sees. The API checks access again on every
// request; this only decides what to show.
export function sectionsFor(account) {
  const role = account.activeRole;
  const orgs = account.organizations || [];
  const inOrg = orgs.length > 0;
  const devOrg = orgs.find((o) => o.type === 'developer');
  const agencyOrg = orgs.find((o) => o.type === 'agency');
  const s = new Set(['overview', 'notifications', 'messages']);
  if (SEEKER_ROLES.includes(role)) ['saved', 'enquiries', 'myVisits', 'searches'].forEach((x) => s.add(x));
  if (LISTING_ROLES.includes(role) || (inOrg && role !== 'channel_partner' && !SEEKER_ROLES.includes(role))) {
    ['properties', 'leads', 'visits', 'followups', 'analytics'].forEach((x) => s.add(x));
  }
  if ((role === 'agency' || role === 'agent') && agencyOrg) s.add('team');
  if ((role === 'developer' || role === 'agent') && devOrg) ['team', 'projects', 'partners'].forEach((x) => s.add(x));
  // Buyers, tenants and partners never see packages.
  if (LISTING_ROLES.includes(role)) s.add('packages');
  if (role === 'channel_partner') ['partnerProjects', 'partnerLeads', 'partnerCommissions', 'visits'].forEach((x) => s.add(x));
  if (['agent', 'broker', 'agency', 'developer', 'channel_partner'].includes(role)) s.add('verification');
  return s;
}
