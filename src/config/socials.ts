export type SocialIconId =
  | 'twitch'
  | 'youtube'
  | 'steam'
  | 'github'
  | 'x'
  | 'instagram'
  | 'reddit';

export interface SocialLink {
  id: SocialIconId;
  label: string;
  href: string;
  ariaLabel: string;
}

export interface StudioPortal {
  name: string;
  tagline: string;
  href: string;
  status: 'coming-soon' | 'live';
  statusLabel: string;
  ariaLabel: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'twitch',
    label: 'Twitch',
    href: 'https://www.twitch.tv/0xhrc',
    ariaLabel: 'Twitch — 0xHRC',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/channel/UCnao3bf8Xlc19IPoJa4IJHw',
    ariaLabel: 'YouTube — 0xHRC',
  },
  {
    id: 'steam',
    label: 'Steam',
    href: 'https://steamcommunity.com/id/0xHRC/',
    ariaLabel: 'Steam — 0xHRC',
  },
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/0xhrc',
    ariaLabel: 'GitHub — 0xHRC',
  },
  {
    id: 'x',
    label: 'X',
    href: 'https://x.com/0xHRC',
    ariaLabel: 'X — 0xHRC',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/0xhrc',
    ariaLabel: 'Instagram — 0xHRC',
  },
  {
    id: 'reddit',
    label: 'Reddit',
    href: 'https://www.reddit.com/user/Electronic_Ticket_28/',
    ariaLabel: 'Reddit — 0xHRC',
  },
];

export const HERETIC_STUDIO: StudioPortal = {
  name: 'HERETIC STUDIO',
  tagline: 'Steam Artwork & Digital Design',
  href: 'https://0xhrc.alfastore.fun',
  status: 'coming-soon',
  statusLabel: 'COMING SOON',
  ariaLabel: 'Heretic Studio — Coming Soon',
};
