import { NavLink } from 'react-router-dom';

import {
  navigationGroups,
} from './navigation.config';

import styles from './Navigation.module.css';

interface NavigationProps {
  onNavigate?: () => void;
}

export default function Navigation({
  onNavigate,
}: NavigationProps) {
  return (
    <nav
      className={styles.navigation}
      aria-label="Main navigation"
    >
      {navigationGroups.map((group) => (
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
