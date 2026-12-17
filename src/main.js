import { ComponentRegistry, WorkspaceStore } from 'mailspring-exports';

import SyncToolbarButton from './sync-toolbar-button';

// Activate is called when the package is loaded.
export function activate() {
  // The toolbar row of the left (sidebar) segment is a flexbox whose items are
  // positioned by CSS `order`. In Mailspring 2.0.2 the Activity bell is at
  // `order: 100` and Compose at `order: 101` (see static/style/workspace.less
  // and the activity package's list.less), so our button gets `order: 100` too
  // and lands directly left of Compose because we are registered later
  // (DOM order breaks the tie).
  ComponentRegistry.register(SyncToolbarButton, {
    location: WorkspaceStore.Location.RootSidebar.Toolbar,
  });
}

// This **optional** method is called when the package is being updated or
// disabled, or when the window is shutting down.
export function deactivate() {
  ComponentRegistry.unregister(SyncToolbarButton);
}

export function serialize() {}
