import componentContracts from './contracts.generated.json' with { type: 'json' };

export interface ComponentContractAttribute {
  readonly name: string;
  readonly type: 'string' | 'boolean' | 'number';
  readonly required: boolean;
  readonly default: string | boolean | number;
  readonly description: string;
}

export interface ComponentContract {
  readonly name: string;
  readonly version: string;
  readonly tag: `feluqa-${string}`;
  readonly purpose: string;
  readonly attributes: readonly ComponentContractAttribute[];
  readonly properties: readonly {
    readonly name: string;
    readonly type: 'string' | 'boolean' | 'number';
    readonly default: string | boolean | number;
    readonly reflectsTo: string;
  }[];
  readonly events: readonly string[];
  readonly accessibility: Readonly<Record<string, string>>;
  readonly cssCustomProperties: readonly {
    readonly name: `--feluqa-${string}`;
    readonly type: string;
    readonly default: string;
  }[];
}

export const contracts = componentContracts as unknown as Readonly<
  Record<string, ComponentContract>
>;
