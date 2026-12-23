export function getInspectionPdf(response, jobId, lang) {
  if (response.headers?.['content-type']?.split(';')[0] !== 'application/pdf' ||
      !(response.data instanceof ArrayBuffer)) {
    throw new Error('Server did not return a PDF.');
  }
  const bytes = new Uint8Array(response.data);
  const signature = [37, 80, 68, 70, 45]; // %PDF-
  if (!signature.every((byte, index) => bytes[index] === byte)) {
    throw new Error('Server returned an invalid PDF.');
  }
  const basename = response.headers?.['content-disposition']?.match(/(?:^|;\s*)filename="(inspection-report-[A-Za-z0-9_-]+\.pdf)"(?:;|$)/)?.[1];
  const safeJobId = String(jobId).replace(/[^A-Za-z0-9_-]/g, '-');
  return { bytes, filename: basename || `inspection-report-${safeJobId}-${lang === 'ms' ? 'ms' : 'en'}.pdf` };
}

export function inspectionReportError(error, fallback) {
  switch (error?.response?.status) {
    case 401: return 'Session expired. Sign in again.';
    case 403: return 'You do not have permission to open this report.';
    case 404: return 'No submitted Site Inspection report is available for this job.';
    case 409: return 'Approve the Site Inspection before exporting its PDF.';
    default: return fallback;
  }
}