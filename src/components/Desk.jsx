import React, { useRef, useState, useCallback, useEffect } from 'react';

export default function Desk({
  desk,
  index,
  student,
  onMoveDesk,
  onAssignStudent,
  onUnassign,
  onSwap,
  onRemoveDesk,
  canvasScale,
  canvasOffset,
  shuffling,
}) {
  const deskRef = useRef(null);
  const [isDraggingDesk, setIsDraggingDesk] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, deskX: 0, deskY: 0 });

  // --- Desk dragging (position on canvas) ---
  const handleMouseDown = useCallback((e) => {
    // Only left click, ignore if clicking buttons
    if (e.button !== 0) return;
    if (e.target.closest('.desk-remove') || e.target.closest('.desk-clear')) return;

    e.preventDefault();
    e.stopPropagation();
    setIsDraggingDesk(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      deskX: desk.x,
      deskY: desk.y,
    };
  }, [desk.x, desk.y]);

  useEffect(() => {
    if (!isDraggingDesk) return;

    const handleMouseMove = (e) => {
      const dx = (e.clientX - dragStart.current.x) / canvasScale;
      const dy = (e.clientY - dragStart.current.y) / canvasScale;
      const newX = Math.round((dragStart.current.deskX + dx) / 12) * 12;
      const newY = Math.round((dragStart.current.deskY + dy) / 12) * 12;
      onMoveDesk(desk.id, newX, newY);
    };

    const handleMouseUp = () => {
      setIsDraggingDesk(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingDesk, desk.id, canvasScale, onMoveDesk]);

  // --- Student drop (assign to desk) ---
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const studentId = e.dataTransfer.getData('application/student-id');
    const sourceDeskId = e.dataTransfer.getData('application/source-desk-id');

    if (studentId) {
      if (sourceDeskId && student) {
        // Swap: student being dragged from another desk to this occupied desk
        onSwap(sourceDeskId, desk.id);
      } else {
        onAssignStudent(desk.id, studentId);
      }
    }
  };

  // --- Drag student FROM this desk ---
  const handleStudentDragStart = (e) => {
    if (!student) return;
    e.dataTransfer.setData('application/student-id', student.id);
    e.dataTransfer.setData('application/source-desk-id', desk.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const isEmpty = !student;

  return (
    <div
      ref={deskRef}
      className={`desk ${isEmpty ? 'empty' : ''} ${isDraggingDesk ? 'dragging-desk' : ''} ${isDragOver ? 'drag-over' : ''} ${shuffling ? 'shuffle-animating' : ''}`}
      style={{
        left: `${desk.x}px`,
        top: `${desk.y}px`,
      }}
      onMouseDown={handleMouseDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      draggable={!!student}
      onDragStart={handleStudentDragStart}
    >
      <span className="desk-number">{index + 1}</span>

      {student ? (
        <>
          <div className="desk-avatar" style={{ background: student.color }}>
            {student.initials}
          </div>
          <span className="desk-student-name">{student.name}</span>
        </>
      ) : (
        <>
          <span className="desk-empty-icon">💺</span>
          <span className="desk-empty-label">Vacío</span>
        </>
      )}

      <button
        className="desk-remove"
        onClick={(e) => {
          e.stopPropagation();
          onRemoveDesk(desk.id);
        }}
        title="Eliminar mesa"
      >
        ✕
      </button>

      {!isEmpty && (
        <button
          className="desk-clear"
          onClick={(e) => {
            e.stopPropagation();
            onUnassign(desk.id);
          }}
          title="Desasignar estudiante"
        >
          ↩
        </button>
      )}
    </div>
  );
}
