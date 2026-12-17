// Test stand-in for Mailspring's `mailspring-exports` module (aliased in
// vitest.config.js). Mailspring 2.0.2 no longer ships the Jasmine spec window
// from the docs, so plugin tests run outside the app against this stub:
// React/localized mirror the real exports, the rest are inspectable fakes.
import React from 'react';

export { React };

export const localized = (s) => s;

export const ComponentRegistry = {
  register(component, options) {
    this._registered.push([component, options]);
  },
  unregister(component) {
    this._unregistered.push(component);
  },
  _registered: [],
  _unregistered: [],
  _reset() {
    this._registered = [];
    this._unregistered = [];
  },
};

export const WorkspaceStore = {
  Location: {
    RootSidebar: { id: 'RootSidebar', Toolbar: { id: 'RootSidebar:Toolbar' } },
  },
};

export const FolderSyncProgressStore = {
  syncing: false,
  phrase: null,
  _subs: [],
  isSyncing() {
    return this.syncing;
  },
  getSummary() {
    return { phrase: this.phrase, progress: 50 };
  },
  listen(cb) {
    this._subs.push(cb);
    return () => {
      this._subs = this._subs.filter((f) => f !== cb);
    };
  },
  setSyncing(syncing, phrase = null) {
    this.syncing = syncing;
    this.phrase = phrase;
    this._subs.slice().forEach((f) => f());
  },
  _reset() {
    this.syncing = false;
    this.phrase = null;
    this._subs = [];
  },
};

export default {
  React,
  localized,
  ComponentRegistry,
  WorkspaceStore,
  FolderSyncProgressStore,
};
