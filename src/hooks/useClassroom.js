import { useState, useCallback, useEffect, useRef } from 'react';

const STORAGE_KEY = 'sala8v0_classroom';

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Fisher-Yates shuffle
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const AVATAR_COLORS = [
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#ef4444', '#f97316',
  '#f59e0b', '#eab308', '#84cc16', '#22c55e',
  '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6',
];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getDefaultState() {
  return {
    students: [],
    desks: [],
    assignments: {}, // deskId -> studentId
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...getDefaultState(), ...parsed };
    }
  } catch (e) {
    console.error('Failed to load classroom state:', e);
  }
  return getDefaultState();
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save classroom state:', e);
  }
}

export default function useClassroom() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);

  // Keep ref in sync
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Persist on change
  useEffect(() => {
    saveState(state);
  }, [state]);

  // --- Students ---
  const addStudent = useCallback((name) => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const student = {
      id: generateId(),
      name: trimmed,
      color: getAvatarColor(trimmed),
      initials: getInitials(trimmed),
    };
    setState(prev => ({
      ...prev,
      students: [...prev.students, student],
    }));
    return student;
  }, []);

  const removeStudent = useCallback((studentId) => {
    setState(prev => {
      // Also remove from assignments
      const newAssignments = { ...prev.assignments };
      for (const [deskId, sId] of Object.entries(newAssignments)) {
        if (sId === studentId) {
          delete newAssignments[deskId];
        }
      }
      return {
        ...prev,
        students: prev.students.filter(s => s.id !== studentId),
        assignments: newAssignments,
      };
    });
  }, []);

  // --- Desks ---
  const addDesk = useCallback((x = 100, y = 100) => {
    const desk = {
      id: generateId(),
      x,
      y,
    };
    setState(prev => ({
      ...prev,
      desks: [...prev.desks, desk],
    }));
    return desk;
  }, []);

  const removeDesk = useCallback((deskId) => {
    setState(prev => {
      const newAssignments = { ...prev.assignments };
      delete newAssignments[deskId];
      return {
        ...prev,
        desks: prev.desks.filter(d => d.id !== deskId),
        assignments: newAssignments,
      };
    });
  }, []);

  const moveDesk = useCallback((deskId, x, y) => {
    setState(prev => ({
      ...prev,
      desks: prev.desks.map(d => d.id === deskId ? { ...d, x, y } : d),
    }));
  }, []);

  // --- Assignments ---
  const assignStudent = useCallback((deskId, studentId) => {
    setState(prev => {
      const newAssignments = { ...prev.assignments };
      // Remove student from any previous desk
      for (const [did, sid] of Object.entries(newAssignments)) {
        if (sid === studentId) {
          delete newAssignments[did];
        }
      }
      newAssignments[deskId] = studentId;
      return { ...prev, assignments: newAssignments };
    });
  }, []);

  const unassignDesk = useCallback((deskId) => {
    setState(prev => {
      const newAssignments = { ...prev.assignments };
      delete newAssignments[deskId];
      return { ...prev, assignments: newAssignments };
    });
  }, []);

  const swapStudents = useCallback((deskId1, deskId2) => {
    setState(prev => {
      const newAssignments = { ...prev.assignments };
      const student1 = newAssignments[deskId1];
      const student2 = newAssignments[deskId2];
      if (student2) newAssignments[deskId1] = student2;
      else delete newAssignments[deskId1];
      if (student1) newAssignments[deskId2] = student1;
      else delete newAssignments[deskId2];
      return { ...prev, assignments: newAssignments };
    });
  }, []);

  // --- Random Assignment ---
  const shuffleAssignments = useCallback(() => {
    setState(prev => {
      const shuffled = shuffleArray(prev.students);
      const newAssignments = {};
      prev.desks.forEach((desk, i) => {
        if (i < shuffled.length) {
          newAssignments[desk.id] = shuffled[i].id;
        }
      });
      return { ...prev, assignments: newAssignments };
    });
  }, []);

  // --- Backup / Restore ---
  const exportBackup = useCallback((fileName) => {
    const backup = {
      version: 1,
      app: 'SALA 8V0',
      name: fileName || 'Respaldo',
      date: new Date().toISOString(),
      data: stateRef.current,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fileName || 'SALA_8V0_Respaldo').replace(/\s+/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const importBackup = useCallback((jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      // Validate structure
      const data = parsed.data || parsed;
      if (!data.students || !data.desks) {
        throw new Error('Formato de respaldo inválido');
      }
      const newState = {
        students: data.students || [],
        desks: data.desks || [],
        assignments: data.assignments || {},
      };
      setState(newState);
      saveState(newState);
      return { success: true, name: parsed.name || 'Respaldo', date: parsed.date };
    } catch (e) {
      console.error('Import error:', e);
      return { success: false, error: e.message };
    }
  }, []);

  const clearAllAssignments = useCallback(() => {
    setState(prev => ({ ...prev, assignments: {} }));
  }, []);

  // --- Computed ---
  const assignedStudentIds = new Set(Object.values(state.assignments));
  const unassignedStudents = state.students.filter(s => !assignedStudentIds.has(s.id));
  const assignedStudents = state.students.filter(s => assignedStudentIds.has(s.id));

  const getStudentForDesk = useCallback((deskId) => {
    const studentId = state.assignments[deskId];
    if (!studentId) return null;
    return state.students.find(s => s.id === studentId) || null;
  }, [state.assignments, state.students]);

  const getDeskForStudent = useCallback((studentId) => {
    for (const [deskId, sId] of Object.entries(state.assignments)) {
      if (sId === studentId) return deskId;
    }
    return null;
  }, [state.assignments]);

  return {
    students: state.students,
    desks: state.desks,
    assignments: state.assignments,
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
  };
}

export { getInitials, getAvatarColor, AVATAR_COLORS };
