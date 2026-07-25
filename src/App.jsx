import React, { useState, useCallback, useRef } from 'react';
import useClassroom from './hooks/useClassroom';
import useTheme from './hooks/useTheme';
import Toolbar from './components/Toolbar';
import StudentPanel from './components/StudentPanel';
import Canvas from './components/Canvas';
import { exportClassroomPdf } from './utils/exportPdf';

export default function App() {
  const {
    students,
    desks,
    assignments,
    unassignedStudents,
    assignedStudents,
    addStudent,
    removeStudent,
    addDesk,
    removeDesk,
    moveDesk,
    assignStudent,
    unassignDesk,
    swapStudents,
    shuffleAssignments,
    clearAllAssignments,
    getStudentForDesk,
    getDeskForStudent,
    exportBackup,
    importBackup,
  } = useClassroom();

  const { theme, toggleTheme } = useTheme();
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [backupModal, setBackupModal] = useState(false);
  const [backupName, setBackupName] = useState('Sala de 8vo');
  const fileInputRef = useRef(null);

  // Toast helper
  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Add desk in a grid-like default position
  const handleAddDesk = useCallback((x, y) => {
    if (x !== undefined && y !== undefined) {
      return addDesk(x, y);
    }
    // Auto-position: find a nice spot
    const cols = 6;
    const spacing = 150;
    const startX = 60;
    const startY = 60;
    const index = desks.length;
    const col = index % cols;
    const row = Math.floor(index / cols);
    return addDesk(startX + col * spacing, startY + row * (spacing * 0.65));
  }, [addDesk, desks.length]);

  // Shuffle with animation
  const handleShuffle = useCallback(() => {
    if (students.length === 0 || desks.length === 0) {
      showToast('⚠️ Necesitas estudiantes y mesas para asignar al azar');
      return;
    }

    setConfirmDialog({
      title: '🎲 Asignar al Azar',
      message: `¿Deseas distribuir aleatoriamente a los ${students.length} estudiantes en ${desks.length} mesas? Esto reemplazará las asignaciones actuales.`,
      onConfirm: () => {
        setConfirmDialog(null);
        setShuffling(true);
        setTimeout(() => {
          shuffleAssignments();
          setShuffling(false);
          showToast('🎲 ¡Puestos asignados al azar!');
        }, 600);
      },
      onCancel: () => setConfirmDialog(null),
    });
  }, [students.length, desks.length, shuffleAssignments, showToast]);

  // Clear all
  const handleClearAll = useCallback(() => {
    setConfirmDialog({
      title: '🔄 Limpiar Asignaciones',
      message: '¿Deseas desasignar a todos los estudiantes de sus puestos?',
      onConfirm: () => {
        setConfirmDialog(null);
        clearAllAssignments();
        showToast('🔄 Todas las asignaciones fueron limpiadas');
      },
      onCancel: () => setConfirmDialog(null),
    });
  }, [clearAllAssignments, showToast]);

  // Export PDF
  const handleExportPdf = useCallback(async () => {
    if (desks.length === 0) {
      showToast('⚠️ No hay mesas para exportar');
      return;
    }
    showToast('📄 Generando PDF...');
    try {
      await exportClassroomPdf(desks, students, assignments);
      showToast('✅ PDF descargado exitosamente');
    } catch (err) {
      console.error('PDF export error:', err);
      showToast('❌ Error al generar el PDF');
    }
  }, [desks, students, assignments, showToast]);

  // --- Backup ---
  const handleBackupClick = useCallback(() => {
    setBackupName('Sala de 8vo');
    setBackupModal(true);
  }, []);

  const handleBackupConfirm = useCallback(() => {
    const name = backupName.trim() || 'Sala de 8vo';
    exportBackup(name);
    setBackupModal(false);
    showToast(`💾 Respaldo "${name}" descargado`);
  }, [backupName, exportBackup, showToast]);

  // --- Restore ---
  const handleRestoreClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileSelected = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.endsWith('.json')) {
      showToast('❌ Solo se aceptan archivos .json');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result;
      if (!content) return;

      setConfirmDialog({
        title: '📂 Restaurar Respaldo',
        message: `¿Deseas restaurar desde "${file.name}"? Esto reemplazará toda la configuración actual (mesas, estudiantes y asignaciones).`,
        onConfirm: () => {
          setConfirmDialog(null);
          const result = importBackup(content);
          if (result.success) {
            const dateInfo = result.date
              ? ` (${new Date(result.date).toLocaleDateString('es-CL')})`
              : '';
            showToast(`✅ Respaldo "${result.name}"${dateInfo} restaurado exitosamente`);
          } else {
            showToast(`❌ Error: ${result.error || 'Archivo inválido'}`);
          }
        },
        onCancel: () => setConfirmDialog(null),
      });
    };
    reader.readAsText(file);
    // Reset input so same file can be selected again
    e.target.value = '';
  }, [importBackup, showToast]);

  // Student management
  const handleAddStudent = useCallback((name) => {
    const student = addStudent(name);
    if (student) {
      showToast(`✅ ${student.name} agregado`);
    }
  }, [addStudent, showToast]);

  const handleRemoveStudent = useCallback((studentId) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    setConfirmDialog({
      title: '⚠️ Retirar Estudiante',
      message: `¿Deseas retirar a "${student.name}" de la lista?`,
      onConfirm: () => {
        setConfirmDialog(null);
        removeStudent(studentId);
        showToast(`🗑️ ${student.name} fue retirado`);
      },
      onCancel: () => setConfirmDialog(null),
    });
  }, [students, removeStudent, showToast]);

  return (
    <div className="app-container">
      <Toolbar
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddDesk={() => handleAddDesk()}
        onShuffle={handleShuffle}
        onClearAll={handleClearAll}
        onExportPdf={handleExportPdf}
        onBackup={handleBackupClick}
        onRestore={handleRestoreClick}
        onTogglePanel={() => setPanelCollapsed(p => !p)}
        panelCollapsed={panelCollapsed}
        studentCount={students.length}
        deskCount={desks.length}
      />

      <div className="app-body">
        <StudentPanel
          students={students}
          unassignedStudents={unassignedStudents}
          assignedStudents={assignedStudents}
          onAddStudent={handleAddStudent}
          onRemoveStudent={handleRemoveStudent}
          getDeskForStudent={getDeskForStudent}
          collapsed={panelCollapsed}
          onToggleCollapse={() => setPanelCollapsed(p => !p)}
        />

        <Canvas
          desks={desks}
          getStudentForDesk={getStudentForDesk}
          onMoveDesk={moveDesk}
          onAssignStudent={assignStudent}
          onUnassignDesk={unassignDesk}
          onSwapStudents={swapStudents}
          onRemoveDesk={removeDesk}
          onAddDesk={handleAddDesk}
          shuffling={shuffling}
        />
      </div>

      {/* Hidden file input for restore */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={handleFileSelected}
      />

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className="toast">{toast}</div>
        </div>
      )}

      {/* Backup Name Modal */}
      {backupModal && (
        <div className="modal-overlay" onClick={() => setBackupModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">💾 Guardar Respaldo</h3>
            <p className="modal-text">
              Asigna un nombre al respaldo. Se descargará como archivo JSON que podrás restaurar después.
            </p>
            <input
              className="add-student-input"
              style={{ width: '100%', marginBottom: '16px' }}
              type="text"
              value={backupName}
              onChange={(e) => setBackupName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleBackupConfirm()}
              placeholder="Ej: Sala de 8vo — Semestre 1"
              autoFocus
              maxLength={60}
            />
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setBackupModal(false)}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={handleBackupConfirm}>
                💾 Descargar Respaldo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog && (
        <div className="modal-overlay" onClick={confirmDialog.onCancel}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{confirmDialog.title}</h3>
            <p className="modal-text">{confirmDialog.message}</p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={confirmDialog.onCancel}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={confirmDialog.onConfirm}>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
