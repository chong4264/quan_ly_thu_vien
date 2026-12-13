import { factories } from "@strapi/strapi";

export default factories.createCoreRouter("api::library-setting.library-setting", {
  config: {
    find: { policies: ["global::is-library-staff"] },
    update: { policies: ["global::is-library-staff"] },
    delete: { policies: ["global::is-library-staff"] },
  },
});
