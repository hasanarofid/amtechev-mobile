export const INSPECTION_FILE_LIMIT = 50 * 1024 * 1024;
export const INSPECTION_VIDEO_TIMEOUT = 10 * 60 * 1000;

export function inspectionFileSizeError(size) {
  if (size === 0) return 'This file is empty. Choose another file.';
  if (size > INSPECTION_FILE_LIMIT) return 'This file exceeds 50 MB. Choose a smaller file or record a shorter video.';
  return null;
}

export function inspectionUploadError(error) {
  const { status, data } = error?.response || {};
  if (status === 413) return 'The server rejected this file because it is too large. Choose a smaller file.';
  if (status === 408 || status === 504 || ['ECONNABORTED', 'ETIMEDOUT'].includes(error?.code)) {
    return 'The upload timed out. Check your connection and reopen the inspection to see if the file was saved before retrying.';
  }
  if (status === 401) return 'Your session has expired. Sign in again and retry the upload.';
  if (!status && (error?.code === 'ERR_NETWORK' || error?.request)) {
    return 'No response from the server. Check your connection and reopen the inspection before retrying.';
  }
  if (status >= 500) return 'The server could not confirm the upload. Reopen the inspection before retrying.';

  const fileError = data?.errors?.file?.[0];
  if (typeof fileError === 'string' && fileError) return fileError;
  if (typeof data?.message === 'string' && data.message) return data.message;
  if (status === 422) return 'The server rejected this file. Check its format and size.';
  return 'Unable to upload the file. Choose another file or try again.';
}