export default {
  routes: [
    {
      method: "POST",
      path: "/patron-types/manage",
      handler: "patron-type.manageCreate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "PUT",
      path: "/patron-types/manage/:documentId",
      handler: "patron-type.manageUpdate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "DELETE",
      path: "/patron-types/manage/:documentId",
      handler: "patron-type.manageDelete",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
  ],
};
