"use client";
import { useActionState, useState } from "react";
import { update } from "@/lib/actions";
import type { Result } from "@/lib/store";
import { useFeedback } from "./feedback";
export default function Reschedule({
  task,
  id,
  due,
  title,
}: {
  task: number;
  id: number;
  due: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(due);
  const notify = useFeedback();
  const [result, action, pending] = useActionState(
    async (prev: Result, form: FormData) => {
      notify("");
      const response = await update(id, "reschedule", prev, form);
      if (response.id) {
        notify(title + " rescheduled for " + date + " (UTC).");
        setOpen(false);
      }
      return response;
    },
    {},
  );
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        aria-expanded={open}
        onClick={() => {
          setDate(due);
          setOpen(!open);
        }}
      >
        {open ? "Cancel" : "Reschedule"}
      </button>
      {open && (
        <form className="reschedule" action={action}>
          <input type="hidden" name="task" value={task} />
          <label>
            New date (UTC)
            <input
              type="date"
              name="due"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              readOnly={pending}
            />
          </label>
          <button disabled={pending || date === due || !date}>
            {pending ? "Saving…" : "Save date"}
          </button>
          {result.errors && <span role="alert">{result.errors.form}</span>}
        </form>
      )}
    </div>
  );
}
