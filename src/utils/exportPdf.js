import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Generates a printable PDF poster of the classroom layout.
 * Creates a hidden DOM element with the layout, renders it to canvas, then exports as PDF.
 */
export async function exportClassroomPdf(desks, students, assignments) {
  // Create hidden container
  const container = document.createElement('div');
  container.style.cssText = `
    position: fixed;
    left: -9999px;
    top: 0;
    width: 1120px;
    height: 790px;
    background: #ffffff;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    z-index: -1;
    padding: 0;
  `;
  document.body.appendChild(container);

  // Find bounding box of all desks
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  desks.forEach(d => {
    minX = Math.min(minX, d.x);
    minY = Math.min(minY, d.y);
    maxX = Math.max(maxX, d.x + 120);
    maxY = Math.max(maxY, d.y + 72);
  });

  const deskWidth = 120;
  const deskHeight = 72;
  const padding = 40;
  const headerHeight = 90;
  const footerHeight = 40;

  // Calculate scale to fit all desks
  const contentWidth = maxX - minX + padding * 2;
  const contentHeight = maxY - minY + padding * 2;
  const availWidth = 1120 - padding * 2;
  const availHeight = 790 - headerHeight - footerHeight - padding;
  const fitScale = Math.min(availWidth / contentWidth, availHeight / contentHeight, 1);

  // Header
  const header = document.createElement('div');
  header.style.cssText = `
    text-align: center;
    padding: 20px 32px 14px;
    border-bottom: 3px solid #6366f1;
    margin-bottom: 8px;
  `;
  header.innerHTML = `
    <h1 style="font-family: 'Inter', sans-serif; font-size: 26px; font-weight: 800; color: #1a1d2e; margin: 0 0 4px 0; letter-spacing: -0.02em;">
      🏫 SALA 8V0 — Distribución de Puestos
    </h1>
    <p style="font-family: 'Inter', sans-serif; font-size: 12px; color: #5a5f7a; margin: 0;">
      Fecha: ${new Date().toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      &nbsp;•&nbsp; ${students.length} estudiantes &nbsp;•&nbsp; ${desks.length} puestos
    </p>
  `;
  container.appendChild(header);

  // Desk area
  const deskArea = document.createElement('div');
  deskArea.style.cssText = `
    position: relative;
    width: ${contentWidth * fitScale}px;
    height: ${contentHeight * fitScale}px;
    margin: 0 auto;
  `;
  container.appendChild(deskArea);

  // Render desks
  desks.forEach((desk, i) => {
    const studentId = assignments[desk.id];
    const student = studentId ? students.find(s => s.id === studentId) : null;

    const deskEl = document.createElement('div');
    const x = (desk.x - minX + padding) * fitScale;
    const y = (desk.y - minY + padding) * fitScale;
    const w = deskWidth * fitScale;
    const h = deskHeight * fitScale;

    deskEl.style.cssText = `
      position: absolute;
      left: ${x}px;
      top: ${y}px;
      width: ${w}px;
      height: ${h}px;
      border-radius: ${10 * fitScale}px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: ${2 * fitScale}px;
      border: ${2 * fitScale}px solid ${student ? '#6366f1' : '#d5d8e0'};
      background: ${student ? '#f0f0ff' : '#f8f9fc'};
      box-sizing: border-box;
    `;

    // Desk number
    const numEl = document.createElement('span');
    numEl.style.cssText = `
      position: absolute;
      top: ${3 * fitScale}px;
      left: ${6 * fitScale}px;
      font-family: 'Inter', sans-serif;
      font-size: ${9 * fitScale}px;
      font-weight: 700;
      color: #8b90a8;
    `;
    numEl.textContent = i + 1;
    deskEl.appendChild(numEl);

    if (student) {
      const avatar = document.createElement('div');
      avatar.style.cssText = `
        width: ${24 * fitScale}px;
        height: ${24 * fitScale}px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Inter', sans-serif;
        font-size: ${10 * fitScale}px;
        font-weight: 700;
        color: white;
        background: ${student.color};
      `;
      avatar.textContent = student.initials;
      deskEl.appendChild(avatar);

      const nameEl = document.createElement('span');
      nameEl.style.cssText = `
        font-family: 'Inter', sans-serif;
        font-size: ${10 * fitScale}px;
        font-weight: 600;
        color: #1a1d2e;
        max-width: ${(w - 10)}px;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;
      nameEl.textContent = student.name;
      deskEl.appendChild(nameEl);
    } else {
      const emptyEl = document.createElement('span');
      emptyEl.style.cssText = `
        font-family: 'Inter', sans-serif;
        font-size: ${10 * fitScale}px;
        color: #8b90a8;
      `;
      emptyEl.textContent = 'Vacío';
      deskEl.appendChild(emptyEl);
    }

    deskArea.appendChild(deskEl);
  });

  // Footer
  const footer = document.createElement('div');
  footer.style.cssText = `
    position: absolute;
    bottom: 10px;
    left: 0;
    right: 0;
    text-align: center;
    font-family: 'Inter', sans-serif;
    font-size: 9px;
    color: #8b90a8;
  `;
  footer.textContent = 'Generado con SALA 8V0 — Gestor de Puestos de Aula';
  container.appendChild(footer);

  // Wait for fonts
  await document.fonts.ready;

  // Render to canvas
  const canvas = await html2canvas(container, {
    scale: 2,
    backgroundColor: '#ffffff',
    logging: false,
    useCORS: true,
    width: 1120,
    height: 790,
  });

  // Generate PDF (landscape A4)
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgData = canvas.toDataURL('image/png');
  pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);

  // Download
  const dateStr = new Date().toISOString().split('T')[0];
  pdf.save(`SALA_8V0_Distribucion_${dateStr}.pdf`);

  // Cleanup
  document.body.removeChild(container);
}
