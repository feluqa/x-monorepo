#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = resolve(packageRoot, 'blocks/manifest.json');
const safeElements = new Set(['section', 'div', 'p', 'h1', 'h2', 'h3', 'span', 'a', 'ul', 'li']);
const safeSlotElements = new Set(['img', 'picture', 'feluqa-icon']);
const validPropertyTypes = new Set(['string', 'number', 'boolean', 'url', 'object[]']);
const errors = [];

/** @param {unknown} value */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** @param {string} file @param {string} message */
function report(file, message) {
  errors.push(`${file}: ${message}`);
}

function validateComposition(node, properties, file, itemFields = new Set()) {
  if (!isRecord(node) || typeof node.element !== 'string' || !safeElements.has(node.element)) {
    report(file, 'composition contains an unsupported or missing element name');
    return;
  }
  const allowedFields = new Set([
    'element',
    'property',
    'hrefProperty',
    'repeatProperty',
    'itemProperty',
    'children',
  ]);
  for (const field of Object.keys(node)) {
    if (!allowedFields.has(field))
      report(file, `composition contains unsupported field "${field}"`);
  }
  if (
    node.property !== undefined &&
    (typeof node.property !== 'string' || !properties.has(node.property))
  ) {
    report(file, `composition references an unknown property: ${String(node.property)}`);
  }
  if (node.hrefProperty !== undefined) {
    const property =
      typeof node.hrefProperty === 'string' ? properties.get(node.hrefProperty) : undefined;
    if (node.element !== 'a' || property?.type !== 'url') {
      report(file, 'hrefProperty must be a URL property on an anchor');
    }
  }
  if (node.repeatProperty !== undefined) {
    const property =
      typeof node.repeatProperty === 'string' ? properties.get(node.repeatProperty) : undefined;
    if (property?.type !== 'object[]')
      report(file, 'repeatProperty must reference an object[] property');
  }
  if (
    node.itemProperty !== undefined &&
    (typeof node.itemProperty !== 'string' || !itemFields.has(node.itemProperty))
  ) {
    report(file, `itemProperty references an unknown repeated field: ${String(node.itemProperty)}`);
  }
  if (node.children !== undefined) {
    if (!Array.isArray(node.children)) report(file, 'composition children must be an array');
    else {
      const repeatProperty =
        typeof node.repeatProperty === 'string' ? properties.get(node.repeatProperty) : undefined;
      const itemProperties = repeatProperty?.constraints?.itemProperties;
      const repeatedFields = isRecord(itemProperties)
        ? new Set(Object.keys(itemProperties))
        : itemFields;
      for (const child of node.children)
        validateComposition(child, properties, file, repeatedFields);
    }
  }
}

function validateBlock(block, file) {
  if (!isRecord(block)) {
    report(file, 'block definition must be a JSON object');
    return;
  }
  for (const field of [
    'id',
    'version',
    'purpose',
    'displayName',
    'editableProperties',
    'slots',
    'composition',
    'responsive',
    'tokens',
    'preview',
    'accessibility',
  ]) {
    if (!Object.hasOwn(block, field)) report(file, `missing required field "${field}"`);
  }
  if (typeof block.id !== 'string' || !/^feluqa\.[a-z][a-z0-9-]*$/.test(block.id))
    report(file, 'id must be a stable feluqa.* identifier');
  if (typeof block.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(block.version))
    report(file, 'version must use semver');
  if (typeof block.purpose !== 'string' || block.purpose.length === 0)
    report(file, 'purpose must be a non-empty string');
  if (!isRecord(block.displayName) || typeof block.displayName.en !== 'string')
    report(file, 'displayName must include an English label');
  if (!Array.isArray(block.editableProperties)) report(file, 'editableProperties must be an array');

  // Step 1: validate editable data fields and establish the binding allow-list.
  const properties = new Map();
  for (const property of Array.isArray(block.editableProperties) ? block.editableProperties : []) {
    if (!isRecord(property) || typeof property.name !== 'string') {
      report(file, 'editable property must have a string name');
      continue;
    }
    if (properties.has(property.name))
      report(file, `duplicate editable property "${property.name}"`);
    if (!validPropertyTypes.has(property.type))
      report(file, `unsupported property type for "${property.name}"`);
    if (!Object.hasOwn(property, 'default'))
      report(file, `property "${property.name}" must declare a default`);
    if (
      property.type === 'object[]' &&
      (!isRecord(property.constraints) || !isRecord(property.constraints.itemProperties))
    ) {
      report(file, `object[] property "${property.name}" must declare itemProperties`);
    }
    properties.set(property.name, property);
  }

  // Step 2: restrict block structure and slots to a small trusted element set.
  if (isRecord(block.composition)) validateComposition(block.composition, properties, file);
  if (!isRecord(block.slots)) report(file, 'slots must be an object');
  else {
    for (const [slotName, slot] of Object.entries(block.slots)) {
      if (
        !/^[a-z][A-Za-z0-9]*$/.test(slotName) ||
        !isRecord(slot) ||
        !Array.isArray(slot.allowedChildren)
      ) {
        report(file, `slot "${slotName}" must declare an allowedChildren array`);
        continue;
      }
      for (const child of slot.allowedChildren) {
        if (typeof child !== 'string' || !safeSlotElements.has(child))
          report(file, `slot "${slotName}" allows an unsupported child element`);
        if (child === 'img' && !slot.requiredAttributes?.includes('alt')) {
          report(file, `slot "${slotName}" must require alt text for images`);
        }
      }
    }
  }

  // Step 3: validate public tokens, preview data, and safe link defaults.
  if (
    !Array.isArray(block.tokens) ||
    block.tokens.some((token) => typeof token !== 'string' || !token.startsWith('--feluqa-'))
  ) {
    report(file, 'tokens must contain only documented --feluqa-* properties');
  }
  if (
    !isRecord(block.preview) ||
    block.preview.strategy !== 'declarative-data' ||
    !isRecord(block.preview.sampleProperties)
  ) {
    report(file, 'preview must use declarative-data with sampleProperties');
  }
  for (const property of properties.values()) {
    if (property.type !== 'url' || typeof property.default !== 'string') continue;
    if (
      property.default.startsWith('//') ||
      /[\r\n]/.test(property.default) ||
      (/^[a-z][a-z\d+.-]*:/i.test(property.default) &&
        !/^(https:|mailto:|tel:)/i.test(property.default))
    ) {
      report(file, `URL property "${property.name}" has an unsafe default`);
    }
  }
  if (
    !isRecord(block.accessibility) ||
    !Object.values(block.accessibility).every((value) => typeof value === 'string')
  ) {
    report(file, 'accessibility guidance must be a string map');
  }
}

// Step 1: load the block index and ensure it lists package-relative JSON files.
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.blocks)) {
  throw new Error('blocks/manifest.json must use schemaVersion 1 and list block files.');
}

// Step 2: validate every definition and enforce unique stable block IDs.
const seenIds = new Set();
for (const file of manifest.blocks) {
  if (typeof file !== 'string' || file.includes('/') || !file.endsWith('.json')) {
    report('blocks/manifest.json', `invalid block definition filename: ${String(file)}`);
    continue;
  }
  const block = JSON.parse(await readFile(resolve(packageRoot, 'blocks', file), 'utf8'));
  validateBlock(block, `blocks/${file}`);
  if (typeof block.id === 'string' && seenIds.has(block.id))
    report(`blocks/${file}`, `duplicate block ID "${block.id}"`);
  if (typeof block.id === 'string') seenIds.add(block.id);
}

if (errors.length > 0) {
  console.error(errors.map((error) => `- ${error}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated ${manifest.blocks.length} declarative block definitions.`);
}
