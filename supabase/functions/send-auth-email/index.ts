import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { handleSendEmailHookRequest } from "./core.js";

Deno.serve((req: Request) =>
  handleSendEmailHookRequest(req, {
    SUPABASE_URL: Deno.env.get("SUPABASE_URL") ?? "",
    RESEND_API_KEY: Deno.env.get("RESEND_API_KEY") ?? "",
    SEND_EMAIL_HOOK_SECRET: Deno.env.get("SEND_EMAIL_HOOK_SECRET") ?? "",
    AUTH_EMAIL_FROM: Deno.env.get("AUTH_EMAIL_FROM") ?? "",
    AUTH_EMAIL_REPLY_TO: Deno.env.get("AUTH_EMAIL_REPLY_TO") ?? "",
  })
);
