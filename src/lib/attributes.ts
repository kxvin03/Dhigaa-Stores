/**
 * Product parameters defined by the admin (Admin → Parameters & Badges).
 * Browser-safe: shared by the admin editor and the storefront.
 *
 * Built-in parameters map to fixed Product columns (fabric, color, ...); their
 * values stay in those columns. Custom parameters keep their values in
 * Product.attributesJson, keyed by the parameter key.
 */

export const ATTRIBUTE_TYPES = ['TEXT', 'NUMBER', 'SELECT', 'MULTISELECT', 'BOOLEAN'] as const;
export type AttributeType = (typeof ATTRIBUTE_TYPES)[number];

export const ATTRIBUTE_TYPE_LABELS: Record<AttributeType, string> = {
  TEXT: 'Text',
  NUMBER: 'Number',
  SELECT: 'Dropdown (one choice)',
  MULTISELECT: 'Multiple choice',
  BOOLEAN: 'Yes / No',
};

export type AttributeValue = string | number | boolean | string[];

export interface AttributeDef {
  id: string;
  key: string;
  label: string;
  type: AttributeType;
  options: string[];
  unit: string | null;
  required: boolean;
  /** Empty = applies to every category. */
  categoryIds: string[];
  showOnCard: boolean;
  showOnProductPage: boolean;
  filterable: boolean;
  displayOrder: number;
  isActive: boolean;
  isBuiltIn: boolean;
}

/** A parameter value as shown on the storefront. */
export interface ProductSpec {
  key: string;
  label: string;
  type: AttributeType;
  /** Display text, e.g. "6.3 m", "Yes", "Wedding, Festive". */
  value: string;
  /** Values used for filtering (one per selected option; "Yes"/"No" for Yes/No). */
  filterValues: string[];
  showOnCard: boolean;
  showOnProductPage: boolean;
  filterable: boolean;
}

/** Fixed Product columns exposed as built-in parameters, in their default order. */
export const BUILT_IN_ATTRIBUTES = [
  { key: 'fabric', label: 'Fabric' },
  { key: 'color', label: 'Colour' },
  { key: 'zariType', label: 'Zari' },
  { key: 'borderType', label: 'Border' },
  { key: 'palluDetails', label: 'Pallu' },
  { key: 'weaveType', label: 'Weave' },
  { key: 'occasion', label: 'Occasion' },
] as const;

export const BUILT_IN_KEYS: ReadonlySet<string> = new Set(BUILT_IN_ATTRIBUTES.map((a) => a.key));

export function appliesTo(def: Pick<AttributeDef, 'categoryIds'>, categoryId: string | null | undefined): boolean {
  return def.categoryIds.length === 0 || (!!categoryId && def.categoryIds.includes(categoryId));
}

export function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === 'string' && value.trim() === '') ||
    (Array.isArray(value) && value.length === 0)
  );
}

/** Display text for a value, or null when there is nothing to show. */
export function formatValue(def: Pick<AttributeDef, 'type' | 'unit'>, value: unknown): string | null {
  if (isEmptyValue(value)) return null;
  switch (def.type) {
    case 'BOOLEAN':
      return value === true || value === 'true' ? 'Yes' : 'No';
    case 'MULTISELECT':
      return Array.isArray(value) ? value.join(', ') : String(value);
    case 'NUMBER':
      return def.unit ? `${value} ${def.unit}` : String(value);
    default:
      return def.unit ? `${value} ${def.unit}` : String(value);
  }
}

export function filterValuesFor(def: Pick<AttributeDef, 'type'>, value: unknown): string[] {
  if (isEmptyValue(value)) return [];
  if (def.type === 'BOOLEAN') return [value === true || value === 'true' ? 'Yes' : 'No'];
  if (Array.isArray(value)) return value.map(String);
  return [String(value)];
}

/** "Blouse included" -> "blouseIncluded" (keys are stable ids stored in product data). */
export function attributeKeyFromLabel(label: string): string {
  const words = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const key = words.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join('');
  return /^[a-z]/.test(key) ? key : `p${key}`;
}

export interface PublicBadge {
  label: string;
  bgColor: string;
  textColor: string;
}
