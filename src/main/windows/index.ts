import { BrowserWindow } from "electron";

import { createMainWindow as createMain, getMainWindow } from "./mainWindow";

import {
  createPIPWindow as createPIP,
  removePIPWindow as removePIP,
} from "./pipWindow";

export const windows = {
  main: {
    create: createMain,
    get: getMainWindow,
  },

  pip: {
    create: () => {
      const mainWindow = getMainWindow();

      if (!mainWindow || mainWindow.isDestroyed()) return;

      createPIP(mainWindow);
    },

    close: removePIP,
  },
};
