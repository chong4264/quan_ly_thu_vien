import { factories } from "@strapi/strapi";
import { createCopyManagement } from "../../../utils/copy-management";

export default factories.createCoreController("api::copy.copy", ({ strapi }) => ({
  async lookup(ctx) {
    const { barcode } = ctx.query as { barcode?: string };
    ctx.body = await strapi.service("api::copy.copy").lookup(barcode);
  },

  async manageList(ctx) {
    ctx.body = await createCopyManagement(strapi).list(ctx.query);
  },

  async manageOptions(ctx) {
    ctx.body = await createCopyManagement(strapi).options();
  },

  async manageHistory(ctx) {
    ctx.body = await createCopyManagement(strapi).history(ctx.params.documentId);
  },

  async manageCreate(ctx) {
    ctx.body = await createCopyManagement(strapi).create(ctx.request.body?.data);
    ctx.status = 201;
  },

  async manageUpdate(ctx) {
    ctx.body = await createCopyManagement(strapi).update(
      ctx.params.documentId,
      ctx.request.body?.data
    );
  },

  async manageBulk(ctx) {
    ctx.body = await createCopyManagement(strapi).bulk(ctx.request.body);
  },

  async manageDelete(ctx) {
    ctx.body = await createCopyManagement(strapi).remove(ctx.params.documentId);
  },
}));
