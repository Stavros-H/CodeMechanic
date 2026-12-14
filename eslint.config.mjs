import coreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

const eslintConfig = [
  {
    ignores: ["dist/**/*", ".next/**/*"],
  },
  ...coreWebVitals,
  ...nextTypeScript,
  firebaseRulesPlugin.configs["flat/recommended"],
];

export default eslintConfig;
