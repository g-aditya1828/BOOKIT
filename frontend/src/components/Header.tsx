
import React from 'react';
import { AuthUser } from '../api/api';

interface HeaderProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  selectedDateText: string;
  user: AuthUser | null;
  onLoginClick: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isDarkMode,
  onToggleTheme,
  selectedDateText,
  user,
  onLoginClick,
  onLogout
}) => {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <a href="#" className="brand-logo">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: 'var(--primary-accent)' }}
          >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="M7 3v18" />
            <path d="M3 7.5h4" />
            <path d="M3 12h18" />
            <path d="M3 16.5h4" />
            <path d="M17 3v18" />
            <path d="M17 7.5h4" />
            <path d="M17 16.5h4" />
          </svg>
          BOOK<span>IT</span>
        </a>

        <div className="badge-pill">Film ▾</div>
        <div className="badge-pill">📅 {selectedDateText}</div>
        <div className="badge-pill">
          ⏰ {new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </div>
      </div>

      <div className="topbar-right">
        <button
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          title="Toggle Cinema Theme"
        >
          {isDarkMode ? '☀️' : '🌙'}
        </button>

        {user ? (
          <div
            className="user-profile"
            style={{ cursor: 'pointer' }}
            title="Click to log out"
            onClick={onLogout}
          >
            <div className="user-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="user-name">
              {user.name} ▾
            </div>
          </div>
        ) : (
          <button
            onClick={onLoginClick}
            style={{
              background: '#e50914',
              border: 'none',
              borderRadius: 8,
              padding: '10px 18px',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Login / Sign up
          </button>
        )}
      </div>
    </header>
  );
};
