import { reactCompilerPreset } from "@vitejs/plugin-react";

/**
 * The one React Compiler setup of the web app. `vite.config.ts` (the app build), the
 * `component-compiled` Vitest project and the compiled-components check
 * (`src/build/__tests__/react-compiler-coverage.test.ts`) all read it, so what the check
 * compiles is what ships. It compiles every client component and hook (`infer`): the web
 * app bans manual memos, so the compiler is not optional and has no off switch.
 */
export function reactCompilerBabelPreset() {
  return reactCompilerPreset({ compilationMode: "infer" });
}
