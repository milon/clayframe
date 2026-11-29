import { applyUpdate, dismissPwaNotice, pwa } from '../state/pwa';
import { exporter } from '../state/exporter';
import { importer } from '../state/importer';
import { useStore } from '../state/store';

/** Online/offline badge for the top bar. */
export function OfflineBadge() {
  const online = useStore(pwa, (s) => s.online);
  return online ? null : <span class="badge" title="Everything keeps working without a connection">Offline</span>;
}

export function PwaToast() {
  const { offlineReady, needRefresh } = useStore(pwa, (s) => s);
  const importing = useStore(importer, (s) => s.running);
  const exporting = useStore(exporter, (s) => s.running);
  const busy = importing || exporting;
  if (!offlineReady && !needRefresh) return null;

  return (
    <div class="toast toast-left" role="status">
      {needRefresh ? (
        <>
          <p>A new version of Clayframe is ready.</p>
          <div class="row">
            <button class="primary" disabled={busy} onClick={applyUpdate}>Reload</button>
            <button onClick={dismissPwaNotice}>Later</button>
          </div>
        </>
      ) : (
        <>
          <p>Clayframe is ready to work offline.</p>
          <div class="row"><button onClick={dismissPwaNotice}>OK</button></div>
        </>
      )}
    </div>
  );
}
