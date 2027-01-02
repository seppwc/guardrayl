import { t, type PlainData, type Schema } from "../../schema/t";
import type { TypeIr } from "../../schema/type-ir";

const KIND = "kind";

/** Parameters that only some of the variants need, by the name of the variant. */
export type ParamsSchemas = Readonly<Record<string, Schema<object>>>;
export type NoParams = Record<never, never>;

export type ParamsOf<Params, VariantName> = VariantName extends keyof Params
  ? Params[VariantName] extends Schema<infer T>
    ? T
    : never
  : NoParams;

type VariantWithParams<VariantName extends string, Params> = {
  [K in VariantName]: { readonly kind: K } & PlainData<ParamsOf<Params, K>>;
}[VariantName];

/** What picks a variant: its name, or an object with its name and parameters if any variant has some. */
export type StrategyVariant<VariantName extends string, Params> = [keyof Params] extends [never]
  ? VariantName
  : VariantWithParams<VariantName, Params>;

function getParamFields(owner: string, params: Schema<object>): Readonly<Record<string, TypeIr>> {
  const ir = params.toIr();
  if (ir.kind !== "object") {
    throw new Error(`${owner} needs a t.object() schema for its parameters.`);
  }
  if (Object.hasOwn(ir.fields, KIND)) {
    throw new Error(`${owner} cannot have a parameter named "${KIND}".`);
  }
  return ir.fields;
}

function createOption(
  strategyName: string,
  variantName: string,
  params: Schema<object> = t.object({}),
): Schema<{ readonly kind: string }> {
  const kind = t.literal(variantName);
  const fields = getParamFields(`Variant "${variantName}" of "${strategyName}"`, params);
  return {
    parse(input) {
      const parsed = params.parse(input);
      return parsed.ok ? { ok: true, value: { ...parsed.value, kind: variantName } } : parsed;
    },
    toIr: () => ({ kind: "object", fields: { [KIND]: kind.toIr(), ...fields } }),
  };
}

/** Accepts the name of a variant, or an object with its name and parameters if any variant has some. */
export function createVariantSchema(
  strategyName: string,
  variantNames: readonly string[],
  params: ParamsSchemas | undefined,
): Schema<string | { readonly kind: string }> {
  if (!params) {
    return t.enum(variantNames as [string, ...string[]]);
  }
  for (const paramsName of Object.keys(params)) {
    if (!variantNames.includes(paramsName)) {
      throw new Error(
        `Strategy "${strategyName}" has parameters for the unknown variant "${paramsName}"`,
      );
    }
  }
  type Option = Schema<{ readonly kind: string }>;
  const options = variantNames.map((variantName) =>
    createOption(strategyName, variantName, params[variantName]),
  );
  return t.discriminatedUnion(KIND, options as [Option, Option, ...Option[]]);
}
