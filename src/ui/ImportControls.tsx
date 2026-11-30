import { useEffect, useRef, useState } from 'preact/hooks';
import { filesFromDataTransfer } from '../import/folder';
import { cancelImport, dismissImport, importer, importImages } from '../state/importer';
import { useStore } from '../state/store';
import { CheckIcon, FolderIcon, ImageIcon, XIcon } from './icons';

/** Hidden folder and file pickers behind two buttons. */
export function ImportButtons({ folderLabel = 'Import folder…' }: { folderLabel?: string }) {
  const folderRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const running = useStore(importer, (s) => s.running);

  useEffect(() => {
    // Not a standard attribute in the JSX types.
    folderRef.current?.setAttribute('webkitdirectory', '');
  }, []);

  const take = (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length) void importImages(files);
  };

  // Folder picks are unreliable on phones; prefer multi-image / zip there.
  const folderOk = typeof window === 'undefined'
    || (
      document.documentElement.dataset.layout !== 'phone'
      && !window.matchMedia('(pointer: coarse)').matches
      && !window.matchMedia('(max-width: 720px)').matches
    );

  return (
    <div class="row">
      {folderOk && (
        <button type="button" disabled={running} onClick={() => folderRef.current?.click()}>
          <FolderIcon />
          {folderLabel}
        </button>
      )}
      <button type="button" disabled={running} onClick={() => filesRef.current?.click()}>
        <ImageIcon />
        Images or zip…
      </button>
      <input ref={folderRef} type="file" multiple hidden onChange={(e) => take(e.currentTarget as HTMLInputElement)} />
      <input ref={filesRef} type="file" multiple accept="image/*,.zip,application/zip" hidden onChange={(e) => take(e.currentTarget as HTMLInputElement)} />
    </div>
  );
}

/** Accept folders or images dropped anywhere on the window. */
export function DropTarget({ hint }: { hint: string }) {
  const [over, setOver] = useState(false);

  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => [...(e.dataTransfer?.types ?? [])].includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth++;
      setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const overFn = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };
    const drop = async (e: DragEvent) => {
      if (!hasFiles(e) || !e.dataTransfer) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      const files = await filesFromDataTransfer(e.dataTransfer);
      if (files.length) void importImages(files);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', overFn);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', overFn);
      window.removeEventListener('drop', drop);
    };
  }, []);

  return over ? <div class="drop-overlay"><p>{hint}</p></div> : null;
}

export function ImportStatus() {
  const s = useStore(importer, (x) => x);
  if (!s.running && !s.finished) return null;

  const imported = s.done - s.skipped.length;
  return (
    <div class="toast" role="status">
      {s.running ? (
        <>
          <p>{s.total ? `Importing ${s.done} of ${s.total}…` : 'Reading…'}</p>
          {s.total ? <progress max={s.total} value={s.done} /> : <progress />}
          <div class="row">
            <button onClick={cancelImport}>
              <XIcon />
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          {s.error ? (
            <p class="notice error">{s.error}</p>
          ) : s.restored ? (
            <p>Restored “{s.restored}” as a new film.</p>
          ) : (
            <p>Imported {imported} {imported === 1 ? 'image' : 'images'}.</p>
          )}
          {s.skipped.length > 0 && (
            <details>
              <summary>{s.skipped.length} could not be read</summary>
              <p class="muted">The browser can't decode these (HEIC and camera RAW are common). Export them as JPEG first.</p>
              <ul class="skipped">{s.skipped.map((n) => <li key={n}>{n}</li>)}</ul>
            </details>
          )}
          <div class="row">
            <button onClick={dismissImport}>
              <CheckIcon />
              Close
            </button>
          </div>
        </>
      )}
    </div>
  );
}
