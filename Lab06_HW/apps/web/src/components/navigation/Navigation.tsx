import { NavLink } from 'react-router-dom';

import {
  ClipboardList,
  LogIn,
  UserCircle,
  UserPlus,
  Upload,
} from 'lucide-react';

import {
  navigationGroups,
} from './navigation.config';

import type {
  NavigationItem,
} from './navigation.config';

import {
  useAuth,
} from '../../features/auth/auth.context';

import styles from './Navigation.module.css';

interface NavigationProps {
  onNavigate?: () => void;
}

export default function Navigation({
  onNavigate,
}: NavigationProps) {
  const auth = useAuth();

  const accountItems: NavigationItem[] = [];

  if (auth.status === 'authenticated') {
    accountItems.push({
      label: 'My profile',
      path: '/profile',
      icon: UserCircle,
    });

    accountItems.push({ label: 'Media upload', path: '/media', icon: Upload });

    const canModerate = auth.user.roles.some(
      (role) =>
        role === 'ADMIN' ||
        role === 'MODERATOR',
    );

    if (canModerate) {
      accountItems.push({
        label: 'Moderation audit',
        path: '/admin/audit',
        icon: ClipboardList,
      });
    }
  } else if (auth.status !== 'loading') {
    accountItems.push(
      {
        label: 'Sign in',
        path: '/login',
        icon: LogIn,
      },

      {
        label: 'Create account',
        path: '/register',
        icon: UserPlus,
      },
    );
  }

  const groups = accountItems.length
    ? [
        ...navigationGroups,

        {
          label: 'Account',
          items: accountItems,
        },
      ]
    : navigationGroups;

  return (
    <nav
      className={styles.navigation}
      aria-label="Main navigation"
    >
      {groups.map((group) => (
        <div
          key={group.label}
          className={styles.group}
        >
          <p className={styles.groupLabel}>
            {group.label}
          </p>

          <ul className={styles.list}>
            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.end ?? false}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      [
                        styles.link,

                        isActive
                          ? styles.active
                          : '',
                      ].join(' ')
                    }
                  >
                    <Icon
                      size={19}
                      aria-hidden="true"
                    />

                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
