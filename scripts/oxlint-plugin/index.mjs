import { booleanPrefix } from "./rules/boolean-prefix.mjs";
/**
 * Local oxlint JS plugin `watchdog`: house rules oxlint has no built-in for (it ships
 * no `no-restricted-syntax`). Loaded from `oxlint.config.ts` `jsPlugins`. One module
 * per rule under `rules/`, shared helpers under `lib/`. A rule's message states the rule
 * and its reason (there is no prose copy elsewhere); its gate test lives in
 * `scripts/__tests__/oxlint-<rule>.gate.test.ts`.
 */
import { boundedInputSchema } from "./rules/bounded-input-schema.mjs";
import { cacheWritesInHooks } from "./rules/cache-writes-only-in-hooks.mjs";
import { componentPropsType } from "./rules/component-props-type.mjs";
import { dbRepoExecFirst } from "./rules/db-repo-exec-first.mjs";
import { dbRepoNoDtoDate } from "./rules/db-repo-no-dto-date.mjs";
import { dbRepoNoJobStatusSet } from "./rules/db-repo-no-job-status-set.mjs";
import { dbRepoNoNotify } from "./rules/db-repo-no-notify.mjs";
import { dbRepoNoRawSql } from "./rules/db-repo-no-raw-sql.mjs";
import { dbRepoNoSqlParam } from "./rules/db-repo-no-sql-param.mjs";
import { dbRepoNoThrow } from "./rules/db-repo-no-throw.mjs";
import { dbRepoNoTransaction } from "./rules/db-repo-no-transaction.mjs";
import { dbRepoNoTrimOrNull } from "./rules/db-repo-no-trim-or-null.mjs";
import { dbRepoNoValidationImport } from "./rules/db-repo-no-validation-import.mjs";
import { dbRepoTrimLookupOnly } from "./rules/db-repo-trim-lookup-only.mjs";
import { effectTryRequiresCatch } from "./rules/effect-try-requires-catch.mjs";
import { handlerNaming } from "./rules/handler-naming.mjs";
import { jobStatusOnlyInLifecycle } from "./rules/job-status-only-in-lifecycle.mjs";
import { mutationOnlyInHooks } from "./rules/mutation-only-in-hooks.mjs";
import { noBannedSurfaceName } from "./rules/no-banned-surface-name.mjs";
import { noBrandCast } from "./rules/no-brand-cast.mjs";
import { noButtonHeightClass } from "./rules/no-button-height-class.mjs";
import { noCoreDbDynamicImport } from "./rules/no-core-db-dynamic-import.mjs";
import { noCoreS3DynamicImport } from "./rules/no-core-s3-dynamic-import.mjs";
import { noCrossDomainRelativeImports } from "./rules/no-cross-domain-relative-imports.mjs";
import { noDecorativeClass } from "./rules/no-decorative-class.mjs";
import { noDerivedCapMetadata } from "./rules/no-derived-cap-metadata.mjs";
import { noEffectRunOutsideEdge } from "./rules/no-effect-run-outside-edge.mjs";
import { noHooksInLib } from "./rules/no-hooks-in-lib.mjs";
import { noInternalModuleMock } from "./rules/no-internal-module-mock.mjs";
import { noOpaqueIdSlice } from "./rules/no-opaque-id-slice.mjs";
import { noReimplementedCustodyMessage } from "./rules/no-reimplemented-custody-message.mjs";
import { noRepoWrapper } from "./rules/no-repo-wrapper.mjs";
import { noTestCasts } from "./rules/no-test-casts.mjs";
import { noTestGlobalDefine } from "./rules/no-test-global-define.mjs";
import { noTestImportsInProduction } from "./rules/no-test-imports-in-production.mjs";
import { noTestSleep } from "./rules/no-test-sleep.mjs";
import { noTsExtensionImport } from "./rules/no-ts-extension-import.mjs";
import { noUntrustedIdImport } from "./rules/no-untrusted-id-import.mjs";
import { oneComponentPerFile } from "./rules/one-component-per-file.mjs";
import { procedureMustBeGuarded } from "./rules/procedure-must-be-guarded.mjs";
import { keysInQueries } from "./rules/query-keys-in-queries-modules.mjs";
import { sharedNoUpwardImports } from "./rules/shared-no-upward-imports.mjs";

export default {
  meta: { name: "watchdog" },
  rules: {
    "boolean-prefix": booleanPrefix,
    "bounded-input-schema": boundedInputSchema,
    "component-props-type": componentPropsType,
    "handler-naming": handlerNaming,
    "db-repo-exec-first": dbRepoExecFirst,
    "db-repo-no-dto-date": dbRepoNoDtoDate,
    "db-repo-no-job-status-set": dbRepoNoJobStatusSet,
    "db-repo-no-notify": dbRepoNoNotify,
    "db-repo-no-raw-sql": dbRepoNoRawSql,
    "db-repo-no-sql-param": dbRepoNoSqlParam,
    "db-repo-no-throw": dbRepoNoThrow,
    "db-repo-no-transaction": dbRepoNoTransaction,
    "db-repo-no-trim-or-null": dbRepoNoTrimOrNull,
    "db-repo-no-validation-import": dbRepoNoValidationImport,
    "db-repo-trim-lookup-only": dbRepoTrimLookupOnly,
    "job-status-only-in-lifecycle": jobStatusOnlyInLifecycle,
    "no-core-db-dynamic-import": noCoreDbDynamicImport,
    "no-core-s3-dynamic-import": noCoreS3DynamicImport,
    "no-brand-cast": noBrandCast,
    "no-untrusted-id-import": noUntrustedIdImport,
    "procedure-must-be-guarded": procedureMustBeGuarded,
    "effect-try-requires-catch": effectTryRequiresCatch,
    "no-effect-run-outside-edge": noEffectRunOutsideEdge,
    "no-decorative-class": noDecorativeClass,
    "no-derived-cap-metadata": noDerivedCapMetadata,
    "no-button-height-class": noButtonHeightClass,
    "no-banned-surface-name": noBannedSurfaceName,
    "no-opaque-id-slice": noOpaqueIdSlice,
    "no-reimplemented-custody-message": noReimplementedCustodyMessage,
    "no-repo-wrapper": noRepoWrapper,
    "mutation-only-in-hooks": mutationOnlyInHooks,
    "cache-writes-only-in-hooks": cacheWritesInHooks,
    "query-keys-in-queries-modules": keysInQueries,
    "shared-no-upward-imports": sharedNoUpwardImports,
    "no-hooks-in-lib": noHooksInLib,
    "one-component-per-file": oneComponentPerFile,
    "no-test-imports-in-production": noTestImportsInProduction,
    "no-ts-extension-import": noTsExtensionImport,
    "no-cross-domain-relative-imports": noCrossDomainRelativeImports,
    "no-internal-module-mock": noInternalModuleMock,
    "no-test-casts": noTestCasts,
    "no-test-global-define": noTestGlobalDefine,
    "no-test-sleep": noTestSleep,
  },
};
