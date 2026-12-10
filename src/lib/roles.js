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
