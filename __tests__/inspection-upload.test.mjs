import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INSPECTION_FILE_LIMIT,
  inspectionFileSizeError,
  inspectionUploadError,
} from '../src/utils/inspectionUpload.mjs';

test('inspection preflight accepts the server size limit and rejects oversized and empty files', () => {
  assert.equal(inspectionFileSizeError(INSPECTION_FILE_LIMIT), null);
  assert.match(inspectionFileSizeError(INSPECTION_FILE_LIMIT + 1), /exceeds 50 MB/);
  assert.match(inspectionFileSizeError(0), /empty/);
  assert.equal(inspectionFileSizeError(undefined), null);
});

test('inspection upload distinguishes proxy limits, timeouts, and connection errors', () => {
  assert.match(inspectionUploadError({ response: { status: 413, data: '<html>' } }), /too large/);
  assert.match(inspectionUploadError({ code: 'ECONNABORTED' }), /timed out/);
  assert.match(inspectionUploadError({ response: { status: 504 } }), /timed out/);
  assert.match(inspectionUploadError({ code: 'ERR_NETWORK' }), /No response/);
  assert.match(inspectionUploadError({ response: { status: 401 } }), /Sign in again/);
  assert.match(inspectionUploadError({ response: { status: 500 } }), /before retrying/);
});

test('inspection upload prefers Laravel file validation and falls back without guessing file size', () => {
  const error = { response: { status: 422, data: { message: 'Invalid', errors: { file: ['Unsupported file format.'] } } } };
  assert.equal(inspectionUploadError(error), 'Unsupported file format.');
  assert.match(inspectionUploadError({ response: { status: 422 } }), /format and size/);
  assert.doesNotMatch(inspectionUploadError(new Error('Unknown failure')), /50 MB/);
});