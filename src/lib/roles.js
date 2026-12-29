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

// The role shown next to the name: the most senior one the account has.
const RANK = ['developer', 'agency', 'broker', 'agent', 'channel_partner', 'owner', 'buyer', 'tenant'];
export const mainRole = (account) => RANK.find((r) => account.roles.includes(r)) || account.primaryRole;

// Which dashboard sections an account sees: everything its roles need, all at
// once, so nobody has to switch roles. The API checks access again on every
// request; this only decides what to show.
export function sectionsFor(account) {
  const has = (...keys) => keys.some((k) => account.roles.includes(k));
  const orgs = account.organizations || [];
  const lister = has(...LISTING_ROLES) || orgs.length > 0;
  // Anyone may post a property; doing so makes them an owner.
  const s = new Set(['overview', 'properties', 'notifications', 'messages', 'saved']);
  if (has(...SEEKER_ROLES)) ['enquiries', 'myVisits', 'searches'].forEach((x) => s.add(x));
  if (lister) ['leads', 'visits', 'followups', 'analytics'].forEach((x) => s.add(x));
  if (orgs.length) s.add('team');
  if (orgs.some((o) => o.type === 'developer')) ['projects', 'partners'].forEach((x) => s.add(x));
  // Buyers, tenants and partners never see packages.
  if (has(...LISTING_ROLES)) ['packages', 'billing'].forEach((x) => s.add(x));
  if (has('channel_partner')) ['programme', 'partnerProjects', 'partnerLeads', 'partnerCommissions', 'visits'].forEach((x) => s.add(x));
  if (has('agent', 'broker', 'agency', 'developer', 'channel_partner')) s.add('verification');
  return s;
}
