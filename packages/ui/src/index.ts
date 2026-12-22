export { LOCALE_NAMES, LOCALES } from "./i18n";
export type { Locale } from "./i18n";
export { rootOptions, startErrorReports } from "./lib/error-reports";
export { reloadAfterUpdate } from "./lib/update-reload";
export type { ErrorReportOptions } from "./lib/error-reports";
export { App } from "./shell/app";
export {
  getShellState,
  openFromSystem,
  RECORD_MENU,
  runShellCommand,
  shellAccelerator,
  shellCommandLabel,
  SHELL_VIEWS,
  shellLabel,
  shellText,
  shellViewLabel,
  subscribeShell,
} from "./shell/shell-api";
export { whenStarted } from "./state/app";
export type {
  NativeText,
  RecentProject,
  ShellCommand,
  ShellState,
  SystemItem,
} from "./shell/shell-api";
export type { CommandId } from "./keys/catalog";
export { setNativeBridge } from "./shell/native-bridge";
export { screenTakenBack } from "./state/full-view";
export { canLeavePage } from "./state/router";
export type {
  NativeBridge,
  NativeConfirmOptions,
  NativeMenuEntry,
  NativeNotice,
} from "./shell/native-bridge";
