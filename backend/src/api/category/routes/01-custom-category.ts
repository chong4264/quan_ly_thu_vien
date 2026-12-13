export default {
  routes: [
    {
      method: "GET",
      path: "/categories/manage",
      handler: "category.manageList",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "POST",
      path: "/categories/manage",
      handler: "category.manageCreate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "PUT",
      path: "/categories/manage/:documentId",
      handler: "category.manageUpdate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "DELETE",
      path: "/categories/manage/:documentId",
      handler: "category.manageDelete",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
  ],
};
