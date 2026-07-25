import React from 'react';
import ThemeToggle from './ThemeToggle';

export default function Toolbar({
  theme,
  onToggleTheme,
  onAddDesk,
  onShuffle,
  onClearAll,
  onExportPdf,
  onBackup,
  onRestore,
  onTogglePanel,
  panelCollapsed,
  studentCount,
  deskCount,
}) {
  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <button
          className="btn btn-ghost btn-icon"
          onClick={onTogglePanel}
          data-tooltip={panelCollapsed ? 'Mostrar Panel' : 'Ocultar Panel'}
        >
          {panelCollapsed ? '☰' : '✕'}
        </button>
        <div className="toolbar-logo">
          <span className="toolbar-logo-icon">🏫</span>
          SALA 8V0
        </div>
      </div>

      <div className="toolbar-center">
        <button
          className="btn btn-secondary"
          onClick={onAddDesk}
          data-tooltip="Agregar mesa"
        >
          <span>➕</span>
          Agregar Mesa
        </button>

        <button
          className="btn btn-primary"
          onClick={onShuffle}
          disabled={studentCount === 0 || deskCount === 0}
          data-tooltip="Distribuir al azar"
        >
          <span>🎲</span>
          Al Azar
        </button>

        <button
          className="btn btn-secondary"
          onClick={onClearAll}
          data-tooltip="Desasignar todos"
        >
          <span>🔄</span>
          Limpiar
        </button>

        <div className="toolbar-divider" />

        <button
          className="btn btn-secondary"
          onClick={onExportPdf}
          disabled={deskCount === 0}
          data-tooltip="Exportar lámina PDF"
        >
          <span>📄</span>
          PDF
        </button>

        <button
          className="btn btn-secondary"
          onClick={onBackup}
          disabled={deskCount === 0 && studentCount === 0}
          data-tooltip="Guardar respaldo JSON"
        >
          <span>💾</span>
          Respaldar
        </button>

        <button
          className="btn btn-secondary"
          onClick={onRestore}
          data-tooltip="Restaurar desde archivo JSON"
        >
          <span>📂</span>
          Restaurar
        </button>
      </div>

      <div className="toolbar-right">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
