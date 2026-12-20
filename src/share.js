// Getting a finished file (a card PNG, the reel MP4) onto the viewer's phone, whatever the browser allows.
//
// The share sheet is the nicest way on a phone, but it fails in ways a viewer can't fix:
//  - Browsers only open it during a tap. Rendering a card takes a few seconds, and by then the tap has expired,
//    so share() throws NotAllowedError.
//  - Some in-app browsers (Instagram's own above all) claim they can share files and then throw NotAllowedError.
// So: share when the tap is still fresh, and when sharing fails for any reason other than the viewer closing
// the sheet, download the file instead. A button that does nothing when tapped is the worst outcome.

export function canShareFile(file) {
  try { return !!navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches; } catch { return false; }
}

// false once the tap that started this has expired (browsers without the API are taken to still have it)
export const tapStillFresh = () => navigator.userActivation?.isActive ?? true;

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * Share the file, or download it when sharing isn't possible.
 * Resolves with { method, error }: method is 'shared', 'saved' (downloaded), 'saved_fallback' (share failed, so
 * it was downloaded instead; error says why) or 'dismissed' (the viewer closed the share sheet).
 */
export async function shareOrSave(file, { title = 'Afterscroll', share = canShareFile(file) } = {}) {
  if (share) {
    try {
      await navigator.share({ files: [file], title });
      return { method: 'shared' };
    } catch (err) {
      if (err?.name === 'AbortError') return { method: 'dismissed' };
      download(file, file.name);
      return { method: 'saved_fallback', error: err };
    }
  }
  download(file, file.name);
  return { method: 'saved' };
}
