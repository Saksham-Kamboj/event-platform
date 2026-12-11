"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { EventSetupProgress, EventSetupStep } from "@/lib/event-workflow";

type EventSetupProgressContextValue = {
  progress: EventSetupProgress;
  completeStep: (step: EventSetupStep) => void;
};

const EventSetupProgressContext =
  createContext<EventSetupProgressContextValue | null>(null);

/** Holds one event's setup progress across its nested workspace navigation. */
export function EventSetupProgressProvider({
  initialProgress,
  children,
}: Readonly<{
  initialProgress: EventSetupProgress;
  children: ReactNode;
}>) {
  const [progress, setProgress] = useState(initialProgress);

  const completeStep = useCallback((step: EventSetupStep) => {
    setProgress((current) => ({
      ...current,
      [step]: "completed",
      ...(step !== "review" && step !== "publish" ? { review: "pending" } : {}),
    }));
  }, []);

  const value = useMemo(
    () => ({ progress, completeStep }),
    [progress, completeStep],
  );

  return (
    <EventSetupProgressContext.Provider value={value}>
      {children}
    </EventSetupProgressContext.Provider>
  );
}

/** Reads the shared event progress state, when rendered inside its workspace. */
export function useEventSetupProgress() {
  return useContext(EventSetupProgressContext);
}
