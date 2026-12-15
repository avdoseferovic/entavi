// Legacy signaling hostname (entavi-signaling.avdo.workers.dev).
//
// Room signaling now lives in the entavi-backend Worker. Released desktop
// builds still connect here, so every request is forwarded to the backend over
// a service binding (WebSocket upgrades included). That keeps old and new
// clients in the same rooms. Remove this Worker once old versions are gone.

interface Env {
  BACKEND: Fetcher;
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return env.BACKEND.fetch(request);
  },
} satisfies ExportedHandler<Env>;
