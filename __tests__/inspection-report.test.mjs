import assert from 'node:assert/strict';
import test from 'node:test';
import { getInspectionPdf, inspectionReportError } from '../src/utils/inspectionReport.mjs';

const pdf = new TextEncoder().encode('%PDF-1.4\n').buffer;
const response = (disposition, type = 'application/pdf', data = pdf) => ({
  headers: { 'content-type': type, 'content-disposition': disposition },
  data,
});

test('inspection export keeps PDF bytes and accepts safe server filename', () => {
  const file = getInspectionPdf(response('attachment; filename="inspection-report-AMTECH-23-ms.pdf"'), 23, 'ms');
  assert.equal(file.filename, 'inspection-report-AMTECH-23-ms.pdf');
  assert.deepEqual(file.bytes, new Uint8Array(pdf));
});

test('inspection export rejects non-PDF or invalid bytes', () => {
  assert.throws(() => getInspectionPdf(response('', 'application/json'), 23, 'en'), /did not return a PDF/);
  assert.throws(() => getInspectionPdf(response('', 'application/pdf', new ArrayBuffer(0)), 23, 'en'), /invalid PDF/);
});

test('inspection export falls back to app-owned filename for unsafe server filenames', () => {
  const file = getInspectionPdf(response('attachment; filename="../other.pdf"'), 23, 'en');
  assert.equal(file.filename, 'inspection-report-23-en.pdf');
});

test('inspection report approval conflicts are shown with next action', () => {
  assert.equal(inspectionReportError({ response: { status: 409 } }, ''), 'Approve the Site Inspection before exporting its PDF.');
});