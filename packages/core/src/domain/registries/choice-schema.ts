import { t, type PlainData, type Schema } from "../../schema/t";
import type { TypeIr } from "../../schema/type-ir";

const KIND = "kind";

/** A definition that a registry can pick by its name. */
export interface Registrable {
  readonly name: string;
  readonly params: Schema<unknown>;
}

/** What picks a definition: its name as `kind`, together with its parameters. */
export type ChoiceOf<Member extends Registrable> = Member extends {
  readonly name: infer Name;
  readonly params: Schema<infer Params>;
}
  ? { readonly kind: Name } & PlainData<Params>
  : never;

type ChoiceSchema = Schema<{ readonly kind: string }>;

function getParamFields(owner: string, params: Schema<unknown>): Readonly<Record<string, TypeIr>> {
  const ir = params.toIr();
  if (ir.kind !== "object") {
    throw new Error(`${owner} needs a t.object() schema for its parameters.`);
  }
  if (Object.hasOwn(ir.fields, KIND)) {
    throw new Error(`${owner} cannot have a parameter named "${KIND}".`);
  }
  return ir.fields;
}

function createOption(registryName: string, { name, params }: Registrable): ChoiceSchema {
  const fields = getParamFields(`"${name}" in registry "${registryName}"`, params);
  return {
    parse(input) {
      const parsed = params.parse(input);
      return parsed.ok ? { ok: true, value: { ...(parsed.value as object), kind: name } } : parsed;
    },
    toIr: () => ({ kind: "object", fields: { [KIND]: t.literal(name).toIr(), ...fields } }),
  };
}

/** Accepts the name of a member as `kind`, together with the parameters of that member. */
export function createChoiceSchema(
  registryName: string,
  members: readonly Registrable[],
): ChoiceSchema {
  const options = members.map((member) => createOption(registryName, member));
  return t.discriminatedUnion(KIND, options as [ChoiceSchema, ChoiceSchema, ...ChoiceSchema[]]);
}
