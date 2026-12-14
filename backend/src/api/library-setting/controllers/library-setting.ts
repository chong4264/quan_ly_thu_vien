import { factories } from "@strapi/strapi";
import { createSettingsManagement } from "../../../utils/system-settings";

export default factories.createCoreController("api::library-setting.library-setting", ({ strapi }) => ({
  async manageGet(ctx) {
    ctx.body = await createSettingsManagement(strapi).getManage();
  },
  async manageUpdate(ctx) {
    ctx.body = await createSettingsManagement(strapi).updateManage(ctx.request.body);
  },
  async manageReset(ctx) {
    ctx.body = await createSettingsManagement(strapi).resetDefaults();
  },
  async testEmail(ctx) {
    const email = (ctx.request.body as any)?.email || ctx.state.user?.email;
    ctx.body = await createSettingsManagement(strapi).sendTestEmail(email);
  },
}));
