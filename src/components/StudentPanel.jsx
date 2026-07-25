import React, { useState, useRef } from 'react';
import StudentCard from './StudentCard';

export default function StudentPanel({
  students,
  unassignedStudents,
  assignedStudents,
  onAddStudent,
  onRemoveStudent,
  getDeskForStudent,
  collapsed,
  onToggleCollapse,
}) {
  const [newName, setNewName] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'unassigned' | 'assigned'
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newName.trim()) {
      onAddStudent(newName);
      setNewName('');
      inputRef.current?.focus();
    }
  };

  const displayStudents = filter === 'unassigned'
    ? unassignedStudents
    : filter === 'assigned'
    ? assignedStudents
    : students;

  return (
    <aside className={`student-panel ${collapsed ? 'collapsed' : ''}`}>
      <div className="panel-header">
        <div className="panel-title">Estudiantes</div>
        <div className="panel-stats">
          <span className="stat-badge total">
            👤 {students.length} total
          </span>
          <span className="stat-badge unassigned">
            ⏳ {unassignedStudents.length} sin puesto
          </span>
          <span className="stat-badge assigned">
            ✓ {assignedStudents.length} asignados
          </span>
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          {['all', 'unassigned', 'assigned'].map(f => (
            <button
              key={f}
              className={`btn btn-ghost ${filter === f ? 'active' : ''}`}
              style={{
                fontSize: '0.7rem',
                padding: '2px 8px',
                borderRadius: 'var(--radius-full)',
                background: filter === f ? 'var(--accent-primary-light)' : 'transparent',
                color: filter === f ? 'var(--accent-primary)' : 'var(--text-tertiary)',
              }}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'Todos' : f === 'unassigned' ? 'Sin Puesto' : 'Asignados'}
            </button>
          ))}
        </div>
      </div>

      <form className="add-student-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          className="add-student-input"
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nombre del estudiante..."
          maxLength={50}
        />
        <button
          type="submit"
          className="btn btn-primary btn-icon"
          disabled={!newName.trim()}
          data-tooltip="Agregar"
        >
          +
        </button>
      </form>

      <div className="student-list">
        {displayStudents.length === 0 ? (
          <div className="student-list-empty">
            <div className="student-list-empty-icon">
              {students.length === 0 ? '📝' : '✅'}
            </div>
            <div className="student-list-empty-text">
              {students.length === 0
                ? 'Agrega estudiantes usando el campo de arriba'
                : filter === 'unassigned'
                ? 'Todos los estudiantes tienen puesto asignado'
                : 'No hay estudiantes asignados aún'}
            </div>
          </div>
        ) : (
          displayStudents.map(student => (
            <StudentCard
              key={student.id}
              student={student}
              isAssigned={!!getDeskForStudent(student.id)}
              onRemove={onRemoveStudent}
            />
          ))
        )}
      </div>
    </aside>
  );
}
