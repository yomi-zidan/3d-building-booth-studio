
/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: "E:/3D-Building-Test/3d-building",

    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
