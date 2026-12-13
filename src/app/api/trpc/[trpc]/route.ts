import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { getSession } from "@/lib/auth";
import { appRouter } from "@/server/routers/_app";

export const runtime = "nodejs";

function handler(req: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: async () => ({ user: await getSession() }),
  });
}

export { handler as GET, handler as POST };
