export type PdfColumn = { label: string; value: (row: any, index: number) => string };

const escapeHtml = (value: unknown) =>
  String(value ?? '—')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export function exportRosterPdf(title: string, subtitle: string, headers: string[], rows: string[][]) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    window.alert('El navegador bloqueó la ventana del PDF. Permite las ventanas emergentes para este sitio e inténtalo nuevamente.');
    return;
  }

  const heading = headers.map((item) => '<th>' + escapeHtml(item) + '</th>').join('');
  const body = rows.map((row, index) =>
    '<tr><td class="number">' + (index + 1) + '</td>' +
    row.map((cell) => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>'
  ).join('');
  const generated = new Intl.DateTimeFormat('es-DO', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());

  printWindow.document.write([
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>', escapeHtml(title), ' - MC28</title>',
    '<style>',
    '@page{size:A4 landscape;margin:14mm 12mm 16mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#172033;margin:0;font-size:10px}',
    'header{border-bottom:3px solid #0056b3;padding-bottom:10px;margin-bottom:14px}.brand{color:#0056b3;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase}',
    'h1{margin:5px 0 3px;font-size:20px;color:#003d80}.subtitle{color:#536174;font-size:10px}.meta{margin-top:7px;color:#64748b;font-size:9px}',
    'table{width:100%;border-collapse:collapse}thead{display:table-header-group}th{background:#003d80;color:#fff;text-align:left;padding:7px 6px;font-size:9px}',
    'td{border-bottom:1px solid #dbe3ee;padding:6px;vertical-align:top}tbody tr:nth-child(even){background:#f3f6fa}.number{width:28px;color:#64748b;text-align:right}',
    'footer{margin-top:12px;color:#64748b;font-size:9px;text-align:right}@media screen{body{padding:18px}}',
    '</style></head><body><header><div class="brand">Gestión MC28 · Mayrenis Corniel 2028</div><h1>',
    escapeHtml(title), '</h1><div class="subtitle">', escapeHtml(subtitle),
    '</div><div class="meta">Generado: ', escapeHtml(generated), ' · Total de registros: ', String(rows.length),
    '</div></header><table><thead><tr><th>#</th>', heading, '</tr></thead><tbody>', body,
    '</tbody></table><footer>Documento generado desde Gestión MC28</footer></body></html>'
  ].join(''));
  printWindow.document.close();
  printWindow.focus();
  window.setTimeout(() => printWindow.print(), 350);
}
