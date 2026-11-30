
import React, { useState } from 'react';
import { api, AuthUser } from '../api/api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = isLogin
        ? await api.login(email.trim(), password)
        : await api.register(name.trim(), email.trim(), password);

      onSuccess(user);
      setPassword('');
    } catch (err: any) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.response?.status === 401
          ? 'Incorrect email or password.'
          : err.response?.status === 409
            ? 'An account with this email already exists.'
            : 'Unable to connect. Please check the backend and try again.');

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const styles: Record<string, React.CSSProperties> = {
    overlay: {
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      background: 'rgba(0,0,0,0.82)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20
    },
    card: {
      position: 'relative',
      width: '100%',
      maxWidth: 420,
      padding: '36px 30px',
      borderRadius: 18,
      background: '#151515',
      border: '1px solid #343434',
      color: '#fff',
      boxShadow: '0 25px 80px rgba(0,0,0,0.5)'
    },
    close: {
      position: 'absolute',
      top: 16,
      right: 18,
      background: 'transparent',
      border: 'none',
      color: '#aaa',
      fontSize: 25,
      cursor: 'pointer'
    },
    logo: {
      textAlign: 'center',
      fontSize: 30,
      fontWeight: 900,
      letterSpacing: 2,
      marginBottom: 8
    },
    subtitle: {
      textAlign: 'center',
      color: '#aaa',
      fontSize: 13,
      marginBottom: 28
    },
    label: {
      display: 'block',
      fontSize: 13,
      marginBottom: 8,
      color: '#ddd'
    },
    input: {
      boxSizing: 'border-box',
      width: '100%',
      padding: '13px 14px',
      borderRadius: 9,
      border: '1px solid #3d3d3d',
      background: '#222',
      color: '#fff',
      outline: 'none',
      fontSize: 14,
      marginBottom: 18
    },
    submit: {
      width: '100%',
      padding: 14,
      borderRadius: 9,
      border: 'none',
      background: '#e50914',
      color: '#fff',
      fontWeight: 800,
      fontSize: 15,
      cursor: loading ? 'not-allowed' : 'pointer',
      opacity: loading ? 0.7 : 1,
      marginTop: 5
    },
    switch: {
      textAlign: 'center',
      color: '#aaa',
      fontSize: 13,
      marginTop: 22
    },
    link: {
      background: 'transparent',
      border: 'none',
      color: '#ff424b',
      fontWeight: 700,
      cursor: 'pointer',
      marginLeft: 5
    },
    error: {
      color: '#ff7777',
      background: 'rgba(229,9,20,0.12)',
      border: '1px solid rgba(229,9,20,0.35)',
      borderRadius: 8,
      padding: 10,
      fontSize: 13,
      marginBottom: 15
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.card} onClick={(e) => e.stopPropagation()}>
        <button style={styles.close} onClick={onClose} aria-label="Close">
          ×
        </button>

        <div style={styles.logo}>
          BOOK<span style={{ color: '#e50914' }}>IT</span>
        </div>

        <div style={styles.subtitle}>
          {isLogin
            ? 'Welcome back. Sign in to continue.'
            : 'Create your account and start booking.'}
        </div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <label style={styles.label}>Full Name</label>
              <input
                style={styles.input}
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
              />
            </>
          )}

          <label style={styles.label}>Email Address</label>
          <input
            style={styles.input}
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isLogin ? 1 : 6}
          />

          {error && <div style={styles.error}>{error}</div>}

          <button
            type="submit"
            style={styles.submit}
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : isLogin
                ? 'LOGIN'
                : 'CREATE ACCOUNT'}
          </button>
        </form>

        <div style={styles.switch}>
          {isLogin ? "Don't have an account?" : 'Already have an account?'}

          <button
            style={styles.link}
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
          >
            {isLogin ? 'Sign up' : 'Login'}
          </button>
        </div>
      </div>
    </div>
  );
};
