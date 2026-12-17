import { React, localized, FolderSyncProgressStore } from 'mailspring-exports';

// Recreates the shape of “Sync” by Rolas Design (The Noun Project, #4899145):
// two thick curved arrows forming a circle. Drawn in the same style as the
// app's own SVGIcons (viewBox 24, stroke currentColor) so it themes and
// colors itself like the rest of the toolbar, without licensing concerns.
class SyncIcon extends React.Component {
  static displayName = 'SyncIcon';

  render() {
    return (
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.78 5.11 A7 7 0 0 1 18.58 14.39" />
        <path d="M20.73 12.59 L18.58 14.39 L18.09 11.63" />
        <path d="M13.22 18.89 A7 7 0 0 1 5.42 9.61" />
        <path d="M3.27 11.41 L5.42 9.61 L5.91 12.37" />
      </svg>
    );
  }
}

export default class SyncToolbarButton extends React.Component {
  static displayName = 'SyncToolbarButton';

  state = { busy: false, phrase: null };
  _clickPending = false;
  _clickedAt = 0;

  // The app's own notion of "a sync is happening" is FolderSyncProgressStore:
  // it watches Folder.localStatus (`busy`) for every account and is the source
  // of the "Checking for mail" phrase the thread list header shows. We spin
  // and lock while it reports syncing. Right after a click we also hold the
  // spin for up to 2s, because the `wake-workers` message reaches mailsync
  // asynchronously and the store may not have flipped to busy yet; once it
  // does, the store takes over (and unlocks us on completion).
  _evaluate = () => {
    const syncing = FolderSyncProgressStore.isSyncing();
    if (this._clickPending) {
      if (syncing || Date.now() - this._clickedAt > 2000) {
        this._clickPending = false;
      }
    }
    const busy = syncing || this._clickPending;
    // The phrase can change while `busy` stays true (Checking for mail ->
    // Scanning messages), so it is part of the state, not read at render time.
    const phrase =
      busy && syncing ? FolderSyncProgressStore.getSummary().phrase || null : null;
    if (busy !== this.state.busy || phrase !== this.state.phrase) {
      this.setState({ busy, phrase });
    }
  };

  componentDidMount() {
    this._evaluate();
    this._unsubscribe = FolderSyncProgressStore.listen(() => this._evaluate());
  }

  componentWillUnmount() {
    if (this._unsubscribe) {
      this._unsubscribe();
    }
  }

  _onClick = () => {
    if (this._clickPending || this.state.busy) {
      return;
    }
    // Exactly what F5 and the “Sync New Mail Now” menu item run. Mailspring 2
    // has no global `atom`; CommandRegistry.add(target, name, cb) is just
    // target.addEventListener(name, cb), and the core WindowEventHandler
    // registers this command on document.body
    // (src/window-event-handler.js -> AppEnv.mailsyncBridge.sendSyncMailNow()).
    // A bubbling CustomEvent on that node hits the handler regardless of focus.
    this._clickPending = true;
    this._clickedAt = Date.now();
    this.setState({ busy: true });
    document.body.dispatchEvent(new CustomEvent('window:sync-mail-now', { bubbles: true }));
    setTimeout(this._evaluate, 2100);
  };

  render() {
    const { busy, phrase } = this.state;
    // Same classes as the core NewItemButton (Compose) so the theme's
    // toolbar-button metrics apply; kept icon-only (like NewItemButton's
    // "compact" mode) so the fixed-width toolbar segment never overflows
    // under the search field.
    return (
      <button
        className={`btn btn-toolbar narrow sync-toolbar-button${busy ? ' syncing btn-disabled' : ''}`}
        title={busy ? localized(phrase || 'Syncing…') : localized('Sync New Mail Now (F5)')}
        aria-label={localized('Sync')}
        aria-disabled={busy}
        disabled={busy}
        onClick={this._onClick}
        style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
      >
        <SyncIcon />
      </button>
    );
  }
}
