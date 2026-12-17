// Behaviour spec for SyncToolbarButton: renders icon-only, dispatches the
// core sync command on click, locks/spins while syncing and unlocks via
// FolderSyncProgressStore (or the ~2s post-click grace) — the pieces we cannot
// eyeball and the ones that broke before (wrong dispatch signature).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';

import SyncToolbarButton from '../src/sync-toolbar-button';
import { FolderSyncProgressStore } from 'mailspring-exports';

let container = null;
let syncEvents = 0;
const onSyncEvent = () => {
  syncEvents += 1;
};

function renderButton() {
  container = document.createElement('div');
  document.body.appendChild(container);
  act(() => {
    ReactDOM.render(React.createElement(SyncToolbarButton), container);
  });
  return container.querySelector('button.sync-toolbar-button');
}

function click(button) {
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  syncEvents = 0;
  FolderSyncProgressStore._reset();
  document.body.addEventListener('window:sync-mail-now', onSyncEvent);
});

afterEach(() => {
  document.body.removeEventListener('window:sync-mail-now', onSyncEvent);
  if (container) {
    act(() => {
      ReactDOM.unmountComponentAtNode(container);
    });
    container.remove();
    container = null;
  }
  vi.useRealTimers();
});

describe('rendering', () => {
  it('is an enabled icon-only button with the sync tooltip', () => {
    const button = renderButton();
    expect(button.querySelector('svg')).toBeTruthy();
    expect(button.textContent).toBe(''); // compact by default
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('title')).toBe('Sync New Mail Now (F5)');
    expect(button.getAttribute('aria-label')).toBe('Sync');
    expect(button.getAttribute('class')).toContain('btn-toolbar');
  });

  it('subscribes to the sync store on mount and cleans up on unmount', () => {
    renderButton();
    expect(FolderSyncProgressStore._subs.length).toBe(1);
    act(() => {
      ReactDOM.unmountComponentAtNode(container);
    });
    expect(FolderSyncProgressStore._subs.length).toBe(0);
  });

  it('starts locked if a sync is already running', () => {
    FolderSyncProgressStore.syncing = true; // evaluated at mount
    const button = renderButton();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('class')).toContain('syncing');
  });
});

describe('click -> sync', () => {
  it('dispatches window:sync-mail-now on document.body and locks', () => {
    const button = renderButton();
    click(button);
    expect(syncEvents).toBe(1);
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('class')).toContain('syncing');
  });

  it('does not dispatch again while busy', () => {
    const button = renderButton();
    click(button);
    click(button);
    expect(syncEvents).toBe(1);
  });

  it('stays locked while the store reports syncing', () => {
    const button = renderButton();
    click(button);
    FolderSyncProgressStore.setSyncing(true, 'Checking for mail');
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('title')).toBe('Checking for mail');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(button.disabled).toBe(true);
  });

  it('unlocks when syncing finishes', () => {
    const button = renderButton();
    click(button);
    FolderSyncProgressStore.setSyncing(true);
    FolderSyncProgressStore.setSyncing(false);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('class')).not.toContain('syncing');
    expect(button.getAttribute('title')).toBe('Sync New Mail Now (F5)');
  });

  it('unlocks after the ~2s grace if mailsync never reported busy', () => {
    const button = renderButton();
    click(button);
    expect(button.disabled).toBe(true);
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(button.disabled).toBe(false);
  });

  it('follows background syncs even without a click', () => {
    const button = renderButton();
    expect(button.disabled).toBe(false);
    FolderSyncProgressStore.setSyncing(true, 'Scanning messages');
    expect(button.disabled).toBe(true);
    FolderSyncProgressStore.setSyncing(false);
    expect(button.disabled).toBe(false);
  });
});
