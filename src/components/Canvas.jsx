import React, { useRef, useState, useCallback, useEffect } from 'react';
import Desk from './Desk';

export default function Canvas({
  desks,
  getStudentForDesk,
  onMoveDesk,
  onAssignStudent,
  onUnassignDesk,
  onSwapStudents,
  onRemoveDesk,
  onAddDesk,
  shuffling,
}) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });

  // --- Zoom ---
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    setScale(prev => Math.min(Math.max(prev + delta, 0.3), 2.5));
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // --- Pan (middle click or right click) ---
  const handleMouseDown = useCallback((e) => {
    // Middle click (1) or right click with alt
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      e.preventDefault();
      setIsPanning(true);
      panStart.current = {
        x: e.clientX,
        y: e.clientY,
        offsetX: offset.x,
        offsetY: offset.y,
      };
    }
  }, [offset]);

  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (e) => {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setOffset({
        x: panStart.current.offsetX + dx,
        y: panStart.current.offsetY + dy,
      });
    };

    const handleMouseUp = () => {
      setIsPanning(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning]);

  // --- Drop student on empty canvas area (creates new desk) ---
  const handleCanvasDrop = (e) => {
    e.preventDefault();
    const studentId = e.dataTransfer.getData('application/student-id');
    const sourceDeskId = e.dataTransfer.getData('application/source-desk-id');
    if (!studentId || sourceDeskId) return; // Don't auto-create desk when dragging from desk

    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / scale;
    const y = (e.clientY - rect.top - offset.y) / scale;
    const snappedX = Math.round(x / 12) * 12;
    const snappedY = Math.round(y / 12) * 12;

    const newDesk = onAddDesk(snappedX - 60, snappedY - 36); // center the desk
    if (newDesk) {
      // Defer assignment to next tick so desk exists in state
      setTimeout(() => onAssignStudent(newDesk.id, studentId), 0);
    }
  };

  const handleCanvasDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  // --- Zoom controls ---
  const zoomIn = () => setScale(prev => Math.min(prev + 0.15, 2.5));
  const zoomOut = () => setScale(prev => Math.max(prev - 0.15, 0.3));
  const resetView = () => { setScale(1); setOffset({ x: 0, y: 0 }); };

  // Context menu prevention
  const handleContextMenu = (e) => e.preventDefault();

  return (
    <div
      ref={containerRef}
      className={`canvas-container ${isPanning ? 'panning' : ''}`}
      onMouseDown={handleMouseDown}
      onContextMenu={handleContextMenu}
      onDragOver={handleCanvasDragOver}
      onDrop={handleCanvasDrop}
    >
      <div
        className="canvas"
        style={{
          backgroundPosition: `${offset.x}px ${offset.y}px`,
          backgroundSize: `${24 * scale}px ${24 * scale}px`,
        }}
      >
        <div
          className="canvas-inner"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
        >
          {desks.map((desk, i) => (
            <Desk
              key={desk.id}
              desk={desk}
              index={i}
              student={getStudentForDesk(desk.id)}
              onMoveDesk={onMoveDesk}
              onAssignStudent={onAssignStudent}
              onUnassign={onUnassignDesk}
              onSwap={onSwapStudents}
              onRemoveDesk={onRemoveDesk}
              canvasScale={scale}
              canvasOffset={offset}
              shuffling={shuffling}
            />
          ))}
        </div>
      </div>

      {/* Canvas Controls */}
      <div className="canvas-controls">
        <button className="btn btn-icon" onClick={zoomIn} data-tooltip="Acercar">
          +
        </button>
        <span className="zoom-indicator">{Math.round(scale * 100)}%</span>
        <button className="btn btn-icon" onClick={zoomOut} data-tooltip="Alejar">
          −
        </button>
        <button className="btn btn-icon" onClick={resetView} data-tooltip="Restablecer vista" style={{ marginTop: '4px' }}>
          ⟲
        </button>
      </div>
    </div>
  );
}
