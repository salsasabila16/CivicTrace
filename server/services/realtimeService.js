import { EventEmitter } from 'node:events';

// Single shared bus for the whole process. Each connected client subscribes.
export const realtimeBus = new EventEmitter();
realtimeBus.setMaxListeners(0);

export function broadcastReportChange(payload) {
  realtimeBus.emit('change', {
    scope: 'report',
    ...payload,
    at: new Date().toISOString(),
  });
}

export function broadcastInfraChange(payload) {
  realtimeBus.emit('change', {
    scope: 'infrastructure',
    ...payload,
    at: new Date().toISOString(),
  });
}
