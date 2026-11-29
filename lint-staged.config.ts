import { defineConfig } from "lint-staged/config";

const oxfmt = "oxfmt --no-error-on-unmatched-pattern";
const oxlint = "oxlint --no-error-on-unmatched-pattern --fix --max-warnings=0";
const stylelint = "stylelint --fix --allow-empty-input --max-warnings=0";

export default defineConfig({
  "*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}": [oxfmt, oxlint],
  "*.css": [oxfmt, stylelint],
  "!(*.css|*.js|*.mjs|*.cjs|*.jsx|*.ts|*.mts|*.cts|*.tsx)": [oxfmt],
});
