"use client";
import { createContext, useContext, useState } from "react";
const Feedback = createContext<(message: string) => void>(() => {});
export const useFeedback = () => useContext(Feedback);
export function ActionFeedback({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("");
  return (
    <Feedback.Provider value={setMessage}>
      <div className="notice" role="status" aria-live="polite">
        {message}
      </div>
      {children}
    </Feedback.Provider>
  );
}
