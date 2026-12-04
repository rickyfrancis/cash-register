import { useState } from 'react';
import { promptInstall, updateNow, usePwa } from '../pwa/pwa';
import { InstallIcon, ShareIcon } from './Icons';

/** Install, update and offline notices for the title screen. Renders nothing when there is nothing to say. */
export function InstallBar() {
  const pwa = usePwa();
  const [iosOpen, setIosOpen] = useState(false);
  if (!pwa.canInstall && !pwa.iosInstallHint && !pwa.updateReady && !pwa.offlineReady) return null;

  return (
    <div className="installbar">
      {pwa.updateReady && (
        <button type="button" className="btn btn--small btn--update" title="A new version is ready" onClick={updateNow}>
          Update now
        </button>
      )}
      {pwa.canInstall && (
        <button type="button" className="btn btn--small" onClick={() => void promptInstall()}>
          <InstallIcon /> Install
        </button>
      )}
      {pwa.iosInstallHint && (
        <>
          <button type="button" className="btn btn--small" aria-expanded={iosOpen} onClick={() => setIosOpen((open) => !open)}>
            <InstallIcon /> Install
          </button>
          {iosOpen && (
            <p className="installbar__hint" role="status">
              To install, tap <ShareIcon /> <strong>Share</strong> in your browser, then <strong>Add to Home Screen</strong>.
            </p>
          )}
        </>
      )}
      {pwa.offlineReady && !pwa.updateReady && (
        <p className="installbar__note" role="status">
          Offline ready
        </p>
      )}
    </div>
  );
}
