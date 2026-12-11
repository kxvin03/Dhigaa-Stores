/**
 * Server side of product parameters: reading definitions, validating
 * definitions from the admin, validating a product's values, and turning a
 * product into storefront specs.
 */
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { ProductAttribute } from '@prisma/client';
import { prisma } from './prisma';
import { CATALOG_TAG, CATALOG_TTL } from './cacheTags';
import { InputError } from './formInput';
import {
  ATTRIBUTE_TYPES,
  BUILT_IN_KEYS,
  appliesTo,
  attributeKeyFromLabel,
  filterValuesFor,
  formatValue,
  isEmptyValue,
  type AttributeDef,
  type AttributeType,
  type AttributeValue,
  type ProductSpec,
} from './attributes';

type Body = Record<string, unknown>;

function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function parseAttributeValues(value: string | null | undefined): Record<string, AttributeValue> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function toAttributeDef(row: ProductAttribute): AttributeDef {
  return {
    id: row.id,
    key: row.key,
    label: row.label,
    type: (ATTRIBUTE_TYPES as readonly string[]).includes(row.type) ? (row.type as AttributeType) : 'TEXT',
    options: parseJsonArray(row.optionsJson),
    unit: row.unit,
    required: row.required,
    categoryIds: parseJsonArray(row.categoryIdsJson),
    showOnCard: row.showOnCard,
    showOnProductPage: row.showOnProductPage,
    filterable: row.filterable,
    displayOrder: row.displayOrder,
    isActive: row.isActive,
    isBuiltIn: row.isBuiltIn,
  };
}

const readAttributeDefs = unstable_cache(
  async (): Promise<AttributeDef[]> => {
    const rows = await prisma.productAttribute.findMany({ orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }] });
    return rows.map(toAttributeDef);
  },
  ['attribute-defs-v1'],
  { tags: [CATALOG_TAG], revalidate: CATALOG_TTL }
);

/** Every parameter definition (active and inactive), in display order. Cached. */
export const getAttributeDefs = cache(() => readAttributeDefs());

// ---------------------------------------------------------------------------
// Definitions (admin)
// ---------------------------------------------------------------------------

function cleanText(value: unknown, label: string, max: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' && typeof value !== 'number') throw new InputError(`${label} must be text`);
  const text = String(value).trim();
  if (text.length > max) throw new InputError(`${label} is too long (max ${max} characters)`);
  return text || null;
}

function cleanList(value: unknown, label: string): string[] {
  if (value === null || value === undefined) return [];
  if (!Array.isArray(value)) throw new InputError(`${label} must be a list`);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const text = cleanText(item, label, 80);
    if (text && !seen.has(text.toLowerCase())) {
      seen.add(text.toLowerCase());
      out.push(text);
    }
  }
  return out;
}

/**
 * Validates a parameter definition from the admin. For built-in parameters only
 * the label, placement, order, categories and active flag can change.
 */
export async function parseAttributeDefInput(body: Body, existing: ProductAttribute | null) {
  const builtIn = existing?.isBuiltIn ?? false;
  const has = (k: string) => k in body;
  const data: Record<string, unknown> = {};

  if (!existing || has('label')) {
    const label = cleanText(body.label, 'Name', 60);
    if (!label) throw new InputError('Name is required');
    data.label = label;
  }

  if (!existing) {
    const key = cleanText(body.key, 'Key', 40) ?? attributeKeyFromLabel(data.label as string);
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key)) throw new InputError('Key must start with a letter and use only letters and numbers');
    if (BUILT_IN_KEYS.has(key)) throw new InputError(`"${key}" is a built-in parameter; choose another name`);
    if (await prisma.productAttribute.findUnique({ where: { key } })) {
      throw new InputError(`A parameter with the key "${key}" already exists; choose another name`);
    }
    data.key = key;
  }

  if (!builtIn) {
    if (!existing || has('type')) {
      const type = body.type ?? 'TEXT';
      if (!(ATTRIBUTE_TYPES as readonly unknown[]).includes(type)) throw new InputError('Unknown parameter type');
      data.type = type;
    }
    const type = (data.type ?? existing?.type) as AttributeType;
    if (!existing || has('options') || has('type')) {
      const options = cleanList(body.options, 'Option');
      if ((type === 'SELECT' || type === 'MULTISELECT') && options.length < 2) {
        throw new InputError('Add at least two choices for a dropdown or multiple-choice parameter');
      }
      if (options.length > 60) throw new InputError('Use at most 60 choices');
      data.optionsJson = type === 'SELECT' || type === 'MULTISELECT' ? JSON.stringify(options) : null;
    }
    if (has('unit')) data.unit = cleanText(body.unit, 'Unit', 16);
    if (has('required')) data.required = Boolean(body.required);
    if (has('filterable')) {
      data.filterable = Boolean(body.filterable) && ['SELECT', 'MULTISELECT', 'BOOLEAN'].includes(type);
    }
  }
  // Built-ins (fabric, colour, occasion, ...) already have their own shop filters.

  if (has('categoryIds')) {
    const ids = cleanList(body.categoryIds, 'Category');
    if (ids.length) {
      const found = await prisma.category.count({ where: { id: { in: ids } } });
      if (found !== ids.length) throw new InputError('One of the chosen categories no longer exists');
    }
    data.categoryIdsJson = ids.length ? JSON.stringify(ids) : null;
  }
  for (const flag of ['showOnCard', 'showOnProductPage', 'isActive'] as const) {
    if (has(flag)) data[flag] = Boolean(body[flag]);
  }
  if (has('displayOrder')) {
    const n = Number(body.displayOrder);
    if (!Number.isInteger(n)) throw new InputError('Order must be a whole number');
    data.displayOrder = n;
  }
  return data;
}

// ---------------------------------------------------------------------------
// Product values
// ---------------------------------------------------------------------------

function coerceValue(def: AttributeDef, raw: unknown): AttributeValue | null {
  if (isEmptyValue(raw)) return null;
  const label = `"${def.label}"`;
  switch (def.type) {
    case 'BOOLEAN':
      if (raw === true || raw === 'true') return true;
      if (raw === false || raw === 'false') return false;
      throw new InputError(`${label} must be Yes or No`);
    case 'NUMBER': {
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new InputError(`${label} must be a number`);
      return n;
    }
    case 'SELECT': {
      const v = String(raw).trim();
      if (!def.options.includes(v)) throw new InputError(`${label}: "${v}" is not one of its choices`);
      return v;
    }
    case 'MULTISELECT': {
      const list = (Array.isArray(raw) ? raw : [raw]).map((x) => String(x).trim()).filter(Boolean);
      const bad = list.find((v) => !def.options.includes(v));
      if (bad) throw new InputError(`${label}: "${bad}" is not one of its choices`);
      return Array.from(new Set(list));
    }
    default: {
      const v = String(raw).trim();
      if (v.length > 300) throw new InputError(`${label} is too long (max 300 characters)`);
      return v;
    }
  }
}

/**
 * Validates a product's custom parameter values against the active parameters
 * for its category. Values of inactive parameters are kept untouched (so
 * turning a parameter off and on again loses nothing); values for parameters
 * that don't apply to the category, or no longer exist, are dropped.
 */
export function validateAttributeValues(
  defs: AttributeDef[],
  categoryId: string,
  raw: unknown,
  previous: Record<string, AttributeValue>
): Record<string, AttributeValue> {
  if (raw !== null && raw !== undefined && (typeof raw !== 'object' || Array.isArray(raw))) {
    throw new InputError('Product parameters must be an object');
  }
  const input = (raw ?? {}) as Body;
  const result: Record<string, AttributeValue> = {};
  for (const def of defs) {
    if (def.isBuiltIn) continue;
    if (!def.isActive) {
      if (def.key in previous) result[def.key] = previous[def.key];
      continue;
    }
    if (!appliesTo(def, categoryId)) continue;
    const value = coerceValue(def, input[def.key]);
    if (value === null) {
      if (def.required) throw new InputError(`"${def.label}" is required for this category`);
      continue;
    }
    result[def.key] = value;
  }
  return result;
}

/** Storefront specs for a product: active parameters for its category that have a value. */
export function productSpecs(
  product: { categoryId: string; attributesJson?: string | null } & Record<string, unknown>,
  defs: AttributeDef[]
): ProductSpec[] {
  const values = parseAttributeValues(product.attributesJson);
  const specs: ProductSpec[] = [];
  for (const def of defs) {
    if (!def.isActive || !appliesTo(def, product.categoryId)) continue;
    const raw = def.isBuiltIn ? product[def.key] : values[def.key];
    const value = formatValue(def, raw);
    if (value === null) continue;
    specs.push({
      key: def.key,
      label: def.label,
      type: def.type,
      value,
      filterValues: def.isBuiltIn ? [String(raw)] : filterValuesFor(def, raw),
      showOnCard: def.showOnCard,
      showOnProductPage: def.showOnProductPage,
      filterable: def.filterable && !def.isBuiltIn,
    });
  }
  return specs;
}
