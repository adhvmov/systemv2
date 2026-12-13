import { autoUpdater } from 'electron-updater';
import log from 'electron-log';
import { app, dialog } from 'electron';

export class AppUpdater {
    constructor() {
        log.transports.file.level = 'debug';
autoUpdater.logger = log;
        autoUpdater.checkForUpdatesAndNotify();

        autoUpdater.on('update-available', () => {
            dialog.showMessageBox({
                type: 'info',
                title: 'Update Available',
                message: 'A new version of ALRAHMAN STORE is available. Would you like to update now?',
                buttons: ['Yes', 'No']
            }).then((buttonIndex) => {
                if (buttonIndex.response === 0) {
                    autoUpdater.downloadUpdate();
                }
            });
    });

        autoUpdater.on('update-not-available', () => {
            log.info('Update not available');
    });

    autoUpdater.on('error', (err) => {
            log.error('Error in auto-updater:', err);
    });

    autoUpdater.on('download-progress', (progressObj) => {
            let logMessage = `Download speed: ${progressObj.bytesPerSecond}`;
            logMessage = `${logMessage} - Downloaded ${progressObj.percent}%`;
            logMessage = `${logMessage} (${progressObj.transferred}/${progressObj.total})`;
            log.info(logMessage);
    });

        autoUpdater.on('update-downloaded', () => {
            dialog.showMessageBox({
                type: 'info',
                title: 'Update Ready',
                message: 'Update downloaded. The application will restart to install the update.',
                buttons: ['Restart']
            }).then(() => {
                setImmediate(() => autoUpdater.quitAndInstall());
            });
        });
    }

    public checkForUpdates() {
    autoUpdater.checkForUpdates();
}
}

export function initAutoUpdater() {
    return new AppUpdater();
} 