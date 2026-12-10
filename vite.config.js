import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * The site's official address, used for canonical URLs, the sitemap, llms.txt and structured data.
 *  1. SITE_URL, if set (for example SITE_URL=https://shankark.com).
 *  2. On Vercel, the project's production domain: shankar-tau.vercel.app today, and shankark.com
 *     automatically once that domain is added to the project.
 *  3. Otherwise https://shankark.com.
 */
const siteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "https://shankark.com"
).replace(/\/+$/, "");

export default defineConfig({
  plugins: [react()],
  define: {
    __SITE_URL__: JSON.stringify(siteUrl),
  },
});
