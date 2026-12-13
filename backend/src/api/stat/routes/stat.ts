import { factories } from "@strapi/strapi";

export default factories.createCoreRouter("api::stat.stat", {
  config: {
    find: { policies: ["global::is-library-staff"] },
    findOne: { policies: ["global::is-library-staff"] },
    create: { policies: ["global::is-library-staff"] },
    update: { policies: ["global::is-library-staff"] },
    delete: { policies: ["global::is-library-staff"] },
  },
});
