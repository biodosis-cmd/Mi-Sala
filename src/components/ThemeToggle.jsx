import React from 'react';

export default function ThemeToggle({ theme, onToggle }) {
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      data-tooltip={theme === 'light' ? 'Modo Oscuro' : 'Modo Claro'}
      aria-label="Alternar tema"
    >
      <div className="theme-toggle-thumb">
        {theme === 'light' ? '☀️' : '🌙'}
      </div>
    </button>
  );
}
