// The registration counterpart of the old built-in "Run Plugin Specs" style
// test (see mailspring-avatars/spec/main-spec.es6), runnable via `npm test`.
import { describe, it, expect, beforeEach } from 'vitest';

import { activate, deactivate } from '../src/main';
import SyncToolbarButton from '../src/sync-toolbar-button';
import { ComponentRegistry, WorkspaceStore } from 'mailspring-exports';

describe('activate', () => {
  beforeEach(() => ComponentRegistry._reset());

  it('registers the button in the RootSidebar toolbar segment', () => {
    activate();
    expect(ComponentRegistry._registered).toEqual([
      [
        SyncToolbarButton,
        { location: WorkspaceStore.Location.RootSidebar.Toolbar },
      ],
    ]);
  });
});

describe('deactivate', () => {
  beforeEach(() => ComponentRegistry._reset());

  it('unregisters the button', () => {
    deactivate();
    expect(ComponentRegistry._unregistered).toEqual([SyncToolbarButton]);
  });
});
