import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 45000,
});

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAsJSON(filename, data) {
  downloadTextFile(
    filename.endsWith('.json') ? filename : `${filename}.json`,
    JSON.stringify(data, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportAsMarkdown(filename, markdownText) {
  downloadTextFile(
    filename.endsWith('.md') ? filename : `${filename}.md`,
    markdownText,
    'text/markdown;charset=utf-8'
  );
}

export function extractErrorMessage(err) {
  return (
    err?.response?.data?.detail ||
    err?.message ||
    'Request failed. Verify the FastAPI server is running on port 8000.'
  );
}
