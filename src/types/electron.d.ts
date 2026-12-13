interface PrintResponse {
  success: boolean;
  error?: string;
}

interface ElectronAPI {
  _debug: {
    preloadExecuted: boolean;
    timestamp: number;
  };
  ipcRenderer: {
    send: (channel: string, ...args: any[]) => void;
    on: (channel: string, func: (...args: any[]) => void) => void;
    invoke: (channel: string, ...args: any[]) => Promise<any>;
    removeListener: (channel: string, func: (...args: any[]) => void) => void;
  };
  printInvoice: (html: string) => Promise<PrintResponse>;
  backup: {
    selectDirectory: () => Promise<string>;
    saveFile: (data: any, filePath: string) => Promise<void>;
  };
}

declare global {
  interface Window {
    electron: ElectronAPI;
  }
}

export {}; 