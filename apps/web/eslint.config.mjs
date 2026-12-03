import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
export default defineConfig(
  ...nextVitals,
  globalIgnores([".next/**", "node_modules/**"]),
  {
    rules: {
      // Data-loading effects are intentional in this client-heavy dashboard.
      "react-hooks/set-state-in-effect": "off",
    },
  },
);
