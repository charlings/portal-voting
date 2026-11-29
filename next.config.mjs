/** @type {import('next').NextConfig} */
const nextConfig = {
  /* This app has no server-side data fetching — every page is a thin
     server shell around client components that talk to Firebase
     directly in the browser. Cache Components / PPR is for apps that
     mix dynamic server data with static shells, which doesn't apply
     here, so it's switched off to keep builds simple and predictable. */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
