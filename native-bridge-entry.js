import { Printer } from '@capgo/capacitor-printer';
import { LocalNotifications } from '@capacitor/local-notifications';

// Servicios nativos locales; no se sincronizan ni transmiten datos.
window.HPJRMPrinter = Printer;
window.HPJRMNotifications = LocalNotifications;

import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { App } from '@capacitor/app';
window.HPJRMAuth = BiometricAuth;
window.HPJRMApp = App;
