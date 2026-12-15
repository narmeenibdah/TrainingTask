"use client";
import { useActionState } from "react";
import { useFeedback } from "./feedback";
import type { Result } from "@/lib/store";
import { update } from "@/lib/actions";
export default function Operation({
  id,
  kind,
  task,
  title,
}: {
  id: number;
  kind: "note" | "schedule" | "complete";
  task?: number;
  title?: string;
}) {
  const notify = useFeedback();
  const [state, action, pending] = useActionState(
    async (prev: Result, form: FormData) => {
      notify("");
      const result = await update(id, kind, prev, form);
      if (result.id && kind === "complete")
        notify((title ?? "Task") + " completed.");
      return result;
    },
    {},
  );
  return (
    <form className="operation" action={action}>
      {kind === "note" ? (
        <label>
          Internal note
          <textarea
            name="text"
            required
            maxLength={1500}
            placeholder="Add context for your team"
          />
        </label>
      ) : kind === "schedule" ? (
        <>
          <label>
            Follow-up
            <input
              name="text"
              required
              maxLength={120}
              placeholder="What needs to happen?"
            />
          </label>
          <label>
            Due date (UTC)
            <input type="date" name="due" required />
          </label>
        </>
      ) : (
        <input name="task" type="hidden" value={task} />
      )}
      <button disabled={pending}>
        {pending
          ? "Saving…"
          : kind === "note"
            ? "Add note"
            : kind === "schedule"
              ? "Schedule"
              : "Complete"}
      </button>
      {state.errors && <span role="alert">{state.errors.form}</span>}
    </form>
  );
}
