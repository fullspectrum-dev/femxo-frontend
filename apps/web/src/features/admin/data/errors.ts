import type { RecordRow } from "./records";

/** A refusal from the API, in the one shape the admin screens handle. */
export class ApiRefusal extends Error {
  constructor(
    readonly code: "FORBIDDEN" | "INTERNAL_ERROR" | "INVALID_TRANSITION" | "NOT_FOUND",
    message: string
  ) {
    super(message);
    this.name = "ApiRefusal";
  }
}

/** A page of rows. `total` is null: the API pages by cursor and doesn't count. */
export interface Page {
  items: RecordRow[];
  nextCursor: string | null;
  total: number | null;
}

export interface ListQuery {
  q?: string;
  status?: string;
  cursor?: string | null;
  limit: number;
  flags?: readonly string[];
  /** First and last day (YYYY-MM-DD, India time) for views with a date range. */
  from?: string;
  to?: string;
  /** Smallest and largest amount in paise, for views with an amount range. */
  minPaise?: number;
  maxPaise?: number;
  /** The value picked in the view's `choiceFilter` (e.g. a warehouse ID). */
  choice?: string;
}
