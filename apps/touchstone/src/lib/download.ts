/**
 * Triggers a browser file download and defers object-URL revocation so
 * Safari and Firefox do not cancel the download before reading the Blob.
 */
export function downloadJsonFile(filename: string, data: string | object): void {
  const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
