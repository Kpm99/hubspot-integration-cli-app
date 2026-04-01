// @ts-check
import { defineConfig ,envField} from 'astro/config';
import wix from '@wix/astro';
import react from "@astrojs/react";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  integrations: [wix(), react()],
  image: { domains: ["static.wixstatic.com"] },
  security: { checkOrigin: false },
  devToolbar: { enabled: false },
  // env: {
  //   schema: {
  //     API_URL: envField.string({
  //       context: "client",
  //       access: "public",
  //       optional: true,
  //     }),
  //     PORT: envField.number({
  //       context: "server",
  //       access: "public",
  //       default: 4321,
  //     }),
  //     API_SECRET_KEY: envField.string({ context: "server", access: "secret" }),
  //   },
  // },
});
