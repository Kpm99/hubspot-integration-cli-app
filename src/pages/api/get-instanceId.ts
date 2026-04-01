import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";

export const GET: APIRoute = async ({ request }) => {
  try {
    const { instanceId } = await auth.getTokenInfo();
    console.log(`App instance ID: ${instanceId}`);
    return new Response(instanceId);
  } catch (err) {
    console.log("Log from GET.");
    return new Response(JSON.stringify(err));
  }
};