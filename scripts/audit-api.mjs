import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const { parse } = createRequire(import.meta.url)('@babel/parser');

export async function auditApi(schemaPath = 'backend-openapi.json') {
  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  const source = fs.readFileSync('src/services/api.js', 'utf8');
  const calls = [];
  const capture = (url, options = {}) => { const call = { url, options }; calls.push(call); return Promise.resolve(call); };
  const context = vm.createContext({ FormData, Blob, File, URLSearchParams, crypto: globalThis.crypto,
    request: capture, upload: (url, data) => capture(url, { method: 'POST', formData: data }),
  });
  vm.runInContext(source.slice(source.indexOf('const api = {')).replace('export default api;', 'globalThis.api = api;'), context);
  const resolve = (model) => model?.$ref ? schema.components.schemas[model.$ref.split('/').pop()] : model;
  const fixture = (model) => {
    model = resolve(model) || {};
    if (model.anyOf) return fixture(model.anyOf.find((entry) => entry.type !== 'null'));
    if (model.const !== undefined) return model.const;
    if (model.enum) return model.enum[0];
    if (model.type === 'object') return Object.fromEntries((model.required || []).map((key) => [key, fixture(model.properties[key])]));
    if (model.type === 'array') return [fixture(model.items)];
    if (model.type === 'integer' || model.type === 'number') return Math.max(model.minimum || 1, (model.exclusiveMinimum || 0) + 1);
    if (model.type === 'boolean') return true;
    if (model.format === 'email') return 'api-audit@example.test';
    if (model.format === 'date') return '2028-01-01';
    if (model.format === 'binary') return new File(['audit'], 'audit.png', { type: 'image/png' });
    return 'audit-value';
  };
  const validate = (model, value, label = 'body') => {
    model = resolve(model) || {};
    if (model.anyOf) {
      if (value === null && model.anyOf.some((entry) => entry.type === 'null')) return [];
      return validate(model.anyOf.find((entry) => entry.type !== 'null'), value, label);
    }
    if (model.type === 'object') {
      const errors = (model.required || []).filter((key) => value?.[key] === undefined).map((key) => `${label}.${key} is required`);
      for (const [key, data] of Object.entries(value || {})) if (data !== undefined && model.properties?.[key]) errors.push(...validate(model.properties[key], data, label + '.' + key));
      return errors;
    }
    if (model.type === 'array') return Array.isArray(value) ? value.flatMap((entry, index) => validate(model.items, entry, label + '[' + index + ']')) : [`${label} must be an array`];
    if (model.type === 'integer' && !Number.isInteger(value)) return [`${label} must be an integer`];
    if (['string', 'number', 'boolean'].includes(model.type) && typeof value !== model.type) return [`${label} must be ${model.type}`];
    if (model.enum && !model.enum.includes(value)) return [`${label} is outside the backend enum`];
    return [];
  };
  const results = [];
  const passThroughModels = new Map();
  for (const [group, methods] of Object.entries(context.api)) for (const [name, fn] of Object.entries(methods)) {
    const names = fn.toString().match(/^\(?([^)]*?)\)?\s*=>/)?.[1]?.split(',').map((part) => part.trim().split('=')[0].trim()).filter(Boolean) || [];
    const args = names.map((param) => {
      if (param === 'file') return new File(['audit'], 'audit.png', { type: 'image/png' });
      if (param === 'ids') return ['audit-id'];
      if (param === 'items') return [{ product_id: 'audit-id', quantity: 1 }];
      if (/amount|lat|lon|radius|limit|offset/i.test(param)) return 10000;
      if (/^(isOnline|unreadOnly)$/.test(param)) return false;
      if (['payload', 'profile', 'updates', 'product', 'order', 'goal', 'config', 'rider', 'evidence', 'credentials', 'filters', 'params', 'coords'].includes(param)) return {};
      return 'audit-id';
    });
    calls.length = 0;
    try { await fn(...args); } catch (err) { results.push({ method: group + '.' + name, errors: [err.message || err.detail], availability: 'local-error' }); continue; }
    const call = calls[0];
    if (!call) { results.push({ method: group + '.' + name, errors: ['No backend request was generated'] }); continue; }
    const url = new URL(call.url, 'https://backend.example');
    const route = Object.keys(schema.paths).filter((route) => new RegExp('^' + route.replace(/\{[^}]+\}/g, '[^/]+') + '$').test(url.pathname))
      .sort((a, b) => (a.includes('{') ? 1 : 0) - (b.includes('{') ? 1 : 0))[0];
    const httpMethod = (call.options.method || 'GET').toLowerCase();
    const operation = schema.paths[route]?.[httpMethod];
    const errors = [];
    if (!operation) errors.push('Method/path is not present in the live backend schema');
    const content = operation?.requestBody?.content;
    const bodyModel = content?.['application/json']?.schema;
    // Supply schema-driven examples to pass-through payload methods. These calls stay entirely local.
    const payloadIndex = names.findIndex((param) => ['payload', 'credentials', 'product', 'order', 'profile', 'updates', 'goal', 'coords', 'rider', 'config'].includes(param));
    if (bodyModel && payloadIndex >= 0 && new RegExp('body:\\s*' + names[payloadIndex] + '(?=[,\\s}])').test(fn.toString())) passThroughModels.set(group + '.' + name, { index: payloadIndex, model: resolve(bodyModel) });
    let inspected = call;
    if (bodyModel && payloadIndex >= 0) {
      args[payloadIndex] = fixture(bodyModel); calls.length = 0;
      await fn(...args); inspected = calls[0];
    }
    if (bodyModel && payloadIndex < 0) {
      const properties = resolve(bodyModel)?.properties || {};
      names.forEach((param, index) => { if (properties[param]?.enum) args[index] = fixture(properties[param]); });
      calls.length = 0; await fn(...args); inspected = calls[0];
    }
    if (content?.['multipart/form-data'] && !inspected.options.formData) errors.push('Backend expects multipart/form-data; frontend sends JSON');
    if (bodyModel) errors.push(...validate(bodyModel, inspected.options.body));
    const params = { ...Object.fromEntries(url.searchParams), ...inspected.options.params };
    for (const parameter of operation?.parameters || []) if (parameter.in === 'query' && parameter.required && params[parameter.name] === undefined) errors.push('Missing query parameter ' + parameter.name);
    results.push({ method: group + '.' + name, httpMethod: httpMethod.toUpperCase(), path: url.pathname, backendRoute: route || null,
      requiresAuth: !!operation?.security?.length, requestMediaType: inspected.options.formData ? 'multipart/form-data' : inspected.options.body ? 'application/json' : null, errors });
  }
  const callSiteWarnings = [];
  const inspectNode = (node, file) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'CallExpression' && node.callee?.object?.object?.name === 'api') {
      const method = node.callee.object.property.name + '.' + node.callee.property.name;
      const definition = passThroughModels.get(method);
      const argument = definition && node.arguments[definition.index];
      if (argument?.type === 'ObjectExpression') {
        const keys = argument.properties.filter((entry) => entry.type === 'ObjectProperty').map((entry) => entry.key.name || entry.key.value);
        const unknown = keys.filter((key) => !definition.model.properties?.[key]);
        const missing = argument.properties.some((entry) => entry.type === 'SpreadElement') ? [] : (definition.model.required || []).filter((key) => !keys.includes(key));
        if (unknown.length || missing.length) callSiteWarnings.push({ file, line: node.loc.start.line, method, ignoredFields: unknown, missingFields: missing });
      }
    }
    for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach((child) => inspectNode(child, file)); else if (value && typeof value === 'object') inspectNode(value, file);
  };
  const inspectDirectory = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = directory + '/' + entry.name;
      if (entry.isDirectory() && entry.name !== 'test') inspectDirectory(file);
      else if (entry.isFile() && /\.(jsx?|mjs)$/.test(file)) inspectNode(parse(fs.readFileSync(file, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }), file);
    }
  };
  inspectDirectory('src');
  return { backend: 'https://fmlbackend.onrender.com', backendVersion: schema.info.version, checkedAt: new Date().toISOString(),
    scope: 'Static route, method and request-contract checks. No authenticated actions or mutations were sent.', total: results.length,
    matched: results.filter((row) => !row.errors.length).length, failures: results.filter((row) => row.errors.length), callSiteWarnings, endpoints: results };
}

if (import.meta.url === pathToFileURL(path.resolve(process.argv[1] || '')).href) {
  const report = await auditApi(process.argv[2] || 'backend-openapi.json');
  fs.mkdirSync('artifacts', { recursive: true });
  fs.writeFileSync('artifacts/api-audit.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ total: report.total, matched: report.matched, failures: report.failures, callSiteWarnings: report.callSiteWarnings }, null, 2));
  process.exitCode = report.failures.length ? 1 : 0;
}
