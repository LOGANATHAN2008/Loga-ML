import { usePwaInstallContext } from '../context/PwaInstallContext';

export function usePwaInstall() {
  const ctx = usePwaInstallContext();
  if (!ctx) {
    return {
      isInstalled: false,
      isIos: false,
      canPromptNative: false,
      showInstallBanner: false,
      iosGuideOpen: false,
      setIosGuideOpen: () => {},
      triggerInstall: async () => false,
      snoozeInstall: () => {},
      markBookingCreated: () => {},
    };
  }
  return ctx;
}
