/**
 * Exporta una colección tabular a CSV con BOM UTF-8 (compatible con Excel en español)
 * y protección frente a inyección de fórmulas en celdas de texto.
 */
export function descargarCsv(
  nombreArchivo: string,
  encabezados: readonly string[],
  filas: readonly (readonly (string | number | null | undefined)[])[],
): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;

  const lineas = [
    encabezados.map(escaparCeldaCsv).join(','),
    ...filas.map((fila) => fila.map(escaparCeldaCsv).join(',')),
  ];

  const contenido = `\uFEFF${lineas.join('\r\n')}`;
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo.endsWith('.csv') ? nombreArchivo : `${nombreArchivo}.csv`;
  enlace.style.display = 'none';
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escaparCeldaCsv(valor: string | number | null | undefined): string {
  let texto = String(valor ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = `'${texto}`;
  }
  if (/[",]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}
