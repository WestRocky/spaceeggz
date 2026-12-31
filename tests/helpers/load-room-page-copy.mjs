import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { roomBuilderMap, roomJargonGlossHtml } from '../../public/js/data/rooms.config.js';

export function loadRoomPageCopy() {
  const sandbox = {
    window: {
      AgentBox: {
        ROOM_REGISTRY: { roomBuilderMap, roomJargonGlossHtml }
      }
    },
    console
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/roomPageCopy.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.RoomPageCopy;
}
