import React, { useState, useCallback } from 'react';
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
  } = useClassroom();

  const { theme, toggleTheme } = useTheme();
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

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

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className="toast">{toast}</div>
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
