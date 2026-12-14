import { factories } from "@strapi/strapi";
import { createShelfManagement } from "../../../utils/catalog-management";

export default factories.createCoreController("api::shelf.shelf", ({ strapi }) => ({
  async manageList(ctx) {
    ctx.body = await createShelfManagement(strapi).list();
  },
  async manageCreate(ctx) {
    ctx.body = await createShelfManagement(strapi).save(ctx.request.body?.data);
    ctx.status = 201;
  },
  async manageUpdate(ctx) {
    ctx.body = await createShelfManagement(strapi).save(
      ctx.request.body?.data,
      ctx.params.documentId
    );
  },
  async manageDelete(ctx) {
    ctx.body = await createShelfManagement(strapi).remove(ctx.params.documentId);
  },
}));
