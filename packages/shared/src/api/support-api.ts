import { z } from "zod";
import { Ticket, type TicketInput } from "../contracts/people";
import type { ApiAdapter } from "./adapter";
import { request } from "./request";

/** `GET /cms/public/contact`: how to reach the company, as published from the admin panel. Every field may be missing. */
const ContactEnvelope = z.object({
  section: z.object({
    content: z
      .object({ phones: z.array(z.string()).optional(), emails: z.array(z.string()).optional(), hours: z.string().optional(), address: z.string().optional() })
      .passthrough(),
  }),
});
export type Contact = z.infer<typeof ContactEnvelope>["section"]["content"];

/** SupportApi: the customer's help requests, each a thread with support. */
export function createSupportApi(adapter: ApiAdapter) {
  const one = (id: string) => `/support/tickets/${encodeURIComponent(id)}`;
  return {
    /** Most recently active first. */
    list: (signal?: AbortSignal) => request(adapter, { method: "GET", path: "/support/tickets", signal }, z.array(Ticket)),
    /** 422 names the wrong fields; an `orderId` must be the customer's own. */
    create: (input: TicketInput) => request(adapter, { method: "POST", path: "/support/tickets", body: input }, Ticket),
    get: (id: string, signal?: AbortSignal) => request(adapter, { method: "GET", path: one(id), signal }, Ticket),
    /** Replying to a ticket that was waiting for the customer (or resolved) reopens it. */
    reply: (id: string, body: string) => request(adapter, { method: "POST", path: `${one(id)}/messages`, body: { body } }, Ticket),
    /** The company's published contact details. */
    contact: async (signal?: AbortSignal) => (await request(adapter, { method: "GET", path: "/cms/public/contact", signal }, ContactEnvelope)).section.content,
  };
}

export type SupportApi = ReturnType<typeof createSupportApi>;
