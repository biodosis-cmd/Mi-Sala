import React from 'react';

export default function StudentCard({ student, isAssigned, onRemove, onDragStart }) {
  const handleDragStart = (e) => {
    e.dataTransfer.setData('application/student-id', student.id);
    e.dataTransfer.setData('text/plain', student.name);
    e.dataTransfer.effectAllowed = 'move';
    e.currentTarget.classList.add('dragging');
    if (onDragStart) onDragStart(student.id);
  };

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('dragging');
  };

  return (
    <div
      className={`student-card ${isAssigned ? 'assigned' : ''}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      title={isAssigned ? `${student.name} (asignado)` : student.name}
    >
      <div
        className="student-card-avatar"
        style={{ background: student.color }}
      >
        {student.initials}
      </div>
      <span className="student-card-name">{student.name}</span>
      <button
        className="student-card-remove"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(student.id);
        }}
        title="Retirar estudiante"
      >
        ✕
      </button>
    </div>
  );
}
