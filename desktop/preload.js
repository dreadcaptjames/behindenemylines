'use strict';
// The only things the game may ask of the desktop.
const { contextBridge, ipcRenderer } = require('electron');
let full = false; ipcRenderer.on('full', (e, on) => full = on); ipcRenderer.invoke('isFull').then(on => full = on);
contextBridge.exposeInMainWorld('desktop', { isFull: () => full, setFull: on => ipcRenderer.send('full', on), playing: on => ipcRenderer.send('playing', on), quit: () => ipcRenderer.send('quit') });
