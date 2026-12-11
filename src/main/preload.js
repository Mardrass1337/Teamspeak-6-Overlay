'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
  ready: () => ipcRenderer.send('ui:ready'),
  size: (w, h) => ipcRenderer.send('overlay:size', { w, h }),
  dragStart: () => ipcRenderer.send('overlay:drag-start'),
  dragEnd: () => ipcRenderer.send('overlay:drag-end'),
  wheel: (dir, shift) => ipcRenderer.send('overlay:wheel', { dir, shift }),
  set: (patch) => ipcRenderer.invoke('settings:set', patch),
  action: (name, arg) => ipcRenderer.invoke('action', name, arg),
});
