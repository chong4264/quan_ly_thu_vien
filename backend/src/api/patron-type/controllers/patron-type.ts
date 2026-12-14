import { factories } from "@strapi/strapi";
import { createSettingsManagement } from "../../../utils/system-settings";

export default factories.createCoreController("api::patron-type.patron-type", ({ strapi }) => ({
  async manageCreate(ctx) {
    ctx.body = await createSettingsManagement(strapi).savePatronType(ctx.request.body?.data);
    ctx.status = 201;
  },
  async manageUpdate(ctx) {
    ctx.body = await createSettingsManagement(strapi).savePatronType(
      ctx.request.body?.data,
      ctx.params.documentId
    );
  },
  async manageDelete(ctx) {
    ctx.body = await createSettingsManagement(strapi).removePatronType(ctx.params.documentId);
  },
}));
