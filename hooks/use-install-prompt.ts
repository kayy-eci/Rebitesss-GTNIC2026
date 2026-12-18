"use client";
import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type InstallWindow = Window & {
  __rebitesInstallPrompt?: BeforeInstallPromptEvent | null;
};

function storedPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === "undefined")
    return null;
  return (window as InstallWindow).__rebitesInstallPrompt ?? null;
}

export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const saved = storedPrompt();
    if (saved)
      setPromptEvent(saved);
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      const deferred = event as BeforeInstallPromptEvent;
      (window as InstallWindow).__rebitesInstallPrompt = deferred;
      setPromptEvent(deferred);
    };
    const onInstalled = () => {
      (window as InstallWindow).__rebitesInstallPrompt = null;
      setPromptEvent(null);
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    const deferred = promptEvent ?? storedPrompt();
    if (!deferred)
      return false;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted")
      setInstalled(true);
    (window as InstallWindow).__rebitesInstallPrompt = null;
    setPromptEvent(null);
    return choice.outcome === "accepted";
  }, [promptEvent]);

  return { canInstall: Boolean(promptEvent) && !installed, installed, install };
}
