import { factories } from "@strapi/strapi";
import { createCategoryManagement } from "../../../utils/catalog-management";

export default factories.createCoreController("api::category.category", ({ strapi }) => ({
  async manageList(ctx) {
    ctx.body = await createCategoryManagement(strapi).list(ctx.query);
  },
  async manageCreate(ctx) {
    ctx.body = await createCategoryManagement(strapi).save(ctx.request.body?.data);
    ctx.status = 201;
  },
  async manageUpdate(ctx) {
    ctx.body = await createCategoryManagement(strapi).save(
      ctx.request.body?.data,
      ctx.params.documentId
    );
  },
  async manageDelete(ctx) {
    ctx.body = await createCategoryManagement(strapi).remove(ctx.params.documentId);
  },
}));
