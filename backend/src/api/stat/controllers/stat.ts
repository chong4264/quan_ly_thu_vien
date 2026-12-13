import { factories } from "@strapi/strapi";
import { createStatService } from "../services/stat";

export default factories.createCoreController("api::stat.stat", ({ strapi }) => ({
  async dashboard(ctx: any) {
    ctx.body = await createStatService(strapi).dashboard();
  },

  async recentTransactions(ctx: any) {
    ctx.body = await createStatService(strapi).recentTransactions(ctx.query);
  },

  async snapshot(ctx: any) {
    ctx.body = await createStatService(strapi).snapshot();
  },
}));
