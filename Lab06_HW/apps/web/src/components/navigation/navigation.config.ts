import {
  Activity,
  CalendarDays,
  ChartNoAxesColumn,
  FolderOpen,
  LayoutDashboard,
  MessagesSquare,
  ShieldCheck,
  Video,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

export interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    label: 'Workspace',
    items: [
      {
        label: 'Overview',
        path: '/',
        icon: LayoutDashboard,
        end: true,
      },
    ],
  },
  {
    label: 'Justice Hub',
    items: [
      {
        label: 'Evidence Feed',
        path: '/justice',
        icon: ShieldCheck,
        end: true,
      },
      {
        label: 'Reels',
        path: '/justice/reels',
        icon: Video,
      },
      {
        label: 'Dossiers',
        path: '/justice/dossiers',
        icon: FolderOpen,
      },
    ],
  },
  {
    label: 'Man Dan FC',
    items: [
      {
        label: 'Crisis Tracker',
        path: '/football',
        icon: Activity,
        end: true,
      },
      {
        label: 'Match results',
        path: '/football/matches',
        icon: CalendarDays,
      },
      {
        label: 'Standings',
        path: '/football/standings',
        icon: ChartNoAxesColumn,
      },
      {
        label: 'Fan Reactions',
        path: '/football/reactions',
        icon: MessagesSquare,
      },
    ],
  },
];
