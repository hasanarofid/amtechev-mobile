import { requireOptionalNativeModule } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import { EncodingType, readAsStringAsync, StorageAccessFramework } from 'expo-file-system/legacy';
import { Platform, Share } from 'react-native';

const androidShare = Platform.OS === 'android' ? requireOptionalNativeModule('InspectionReportFiles') : null;

function removeCachedFile(file) {
  try {
    if (file.exists) file.delete();
  } catch {
    // The OS can reclaim the cache if cleanup fails.
  }
}

export async function exportInspectionPdf({ bytes, filename }, action) {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  if (Platform.OS === 'android' && (action === 'save' || !androidShare)) {
    const access = await StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!access.granted) return false;
    const staged = new File(Paths.cache, `inspection-save-${Date.now()}-${filename}`);
    let target;
    try {
      await staged.write(bytes);
      const base64 = await readAsStringAsync(staged.uri, { encoding: EncodingType.Base64 });
      target = await StorageAccessFramework.createFileAsync(access.directoryUri, filename, 'application/pdf');
      await StorageAccessFramework.writeAsStringAsync(target, base64, { encoding: EncodingType.Base64 });
    } catch (error) {
      if (target) await StorageAccessFramework.deleteAsync(target, { idempotent: true }).catch(() => {});
      throw error;
    } finally {
      removeCachedFile(staged);
    }
    return true;
  }

  if (Platform.OS === 'android' && !androidShare) {
    throw new Error('Install the latest app build to share PDF files.');
  }

  const directory = new Directory(Paths.cache, 'inspection-reports');
  directory.create({ idempotent: true, intermediates: true });
  // Leave files readable long enough for receiving apps to finish copying.
  for (const old of directory.list()) {
    if (old instanceof File && old.modificationTime && old.modificationTime < Date.now() - 86_400_000) {
      removeCachedFile(old);
    }
  }
  const file = new File(directory, filename);
  await file.write(bytes);
  if (Platform.OS === 'android') {
    await androidShare.sharePdf(filename);
  } else {
    await Share.share({ url: file.uri }); // Share sheet also offers Save to Files.
  }
  return true;
}