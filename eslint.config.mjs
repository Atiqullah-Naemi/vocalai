import tseslint from "typescript-eslint"

export default tseslint.config(...tseslint.configs.recommended, {
  rules: {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/ban-ts-comment": "error",
    "@typescript-eslint/no-non-null-assertion": "error",
    "no-empty": ["error", { allowEmptyCatch: false }],
    "@typescript-eslint/no-unused-vars": ["error", { caughtErrors: "all" }],
  },
})
