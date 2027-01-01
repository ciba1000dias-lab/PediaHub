import { Printer } from '@capgo/capacitor-printer';

// Exponer solo el servicio de impresión nativo; no se sincronizan ni transmiten datos.
window.HPJRMPrinter = Printer;
