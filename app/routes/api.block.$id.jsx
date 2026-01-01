import { prisma } from "../db.server";
import { cors } from "remix-utils/cors";
import { unauthenticated } from "../shopify.server";
import { getBlockById } from "../models/metafield.server";

export const loader = async ({ request, params }) => {
  const { id } = params;
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");
  
  // Handle OPTIONS request for CORS preflight
  if (request.method === "OPTIONS") {
    return await cors(request, new Response(null, { status: 204 }));
  }

  if (!id) {
    return await cors(request, Response.json({ error: "ID provided" }, { status: 400 }));
  }
  
  if (!shop) {
      return await cors(request, Response.json({ error: "Shop parameter missing" }, { status: 400 }));
  }


  try {
      // Find offline session
      const offlineSession = await prisma.session.findFirst({
        where: { shop, isOnline: false }
      });

      if (!offlineSession) {
        return await cors(request, Response.json({ error: "No offline session found for this shop" }, { status: 500 }));
      }

      const { admin } = await unauthenticated.admin(shop);
      const block = await getBlockById(admin, id);

      if (!block) {
         return await cors(request, Response.json({ error: "Block not found" }, { status: 404 }));
      }

      return await cors(request, Response.json({ block }));
  } catch (e) {
      console.error("[API] Error fetching block:", e);
      return await cors(request, Response.json({ error: "Internal Server Error", details: e.toString() }, { status: 500 }));
  }
};
