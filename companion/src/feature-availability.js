const semver = require('semver');
const idPattern = /^[a-z0-9][a-z0-9-]*$/;

// Read-only observations. These declarations never grant permission to dispatch.
function validateFeatures(manifest) {
  if (manifest.features === undefined) return;
  if (!Array.isArray(manifest.features) || manifest.features.length > 30) throw new Error('Invalid module features.');
  const ids = new Set();
  for (const feature of manifest.features) {
    if (!feature || !idPattern.test(feature.id) || ids.has(feature.id) || typeof feature.name !== 'string' || !feature.name.trim() || feature.name.length > 100) throw new Error('Invalid module feature identity.');
    ids.add(feature.id);
    if (Object.keys(feature).some(key => !['id', 'name', 'modules', 'streamerbot', 'service', 'health', 'actions'].includes(key))) throw new Error('Unknown module feature field.');
    if (feature.streamerbot !== undefined && typeof feature.streamerbot !== 'boolean') throw new Error('Invalid feature connection requirement.');
    if (feature.service !== undefined && feature.service !== true) throw new Error('Feature service must refer to its own service.');
    if ((feature.service || feature.health) && !manifest.service) throw new Error('Feature requires a service declaration.');
    if (feature.modules !== undefined) {
      if (!feature.modules || typeof feature.modules !== 'object' || Array.isArray(feature.modules)) throw new Error('Invalid feature module requirements.');
      for (const [id, range] of Object.entries(feature.modules)) {
        if (!idPattern.test(id) || typeof range !== 'string' || !semver.validRange(range) || !(manifest.dependencies?.modules?.[id] || manifest.dependencies?.optionalModules?.[id])) throw new Error('Feature dependency must be a declared integration.');
      }
    }
    if (feature.actions !== undefined) {
      if (!feature.streamerbot || !feature.actions || typeof feature.actions !== 'object' || Array.isArray(feature.actions) || !Object.keys(feature.actions).length) throw new Error('Feature actions require a native connection and owner map.');
      for (const [owner, names] of Object.entries(feature.actions)) {
        if (!idPattern.test(owner) || (owner !== manifest.id && !feature.modules?.[owner]) || !Array.isArray(names) || !names.length || names.some(name => typeof name !== 'string' || !name.trim() || name.length > 200) || new Set(names).size !== names.length) throw new Error('Invalid feature action owner or names.');
        if (owner === manifest.id && names.some(name => ![...manifest.streamerbot.requiredActions, ...(manifest.streamerbot.optionalActions || [])].includes(name))) throw new Error('Feature action must be declared by its owner.');
      }
    }
    if (feature.health !== undefined && (!feature.service || !Array.isArray(feature.health) || feature.health.some(field => typeof field !== 'string' || !/^[a-zA-Z][a-zA-Z0-9]{0,49}$/.test(field)))) throw new Error('Invalid feature health observations.');
  }
}

function featureAvailability(manifest, context) {
  return (manifest.features || []).map(feature => {
    const reasons = [];
    const own = context.states.get(manifest.id);
    if (['broken', 'incompatible'].includes(own?.state)) reasons.push(own.problem || 'Package unavailable.');
    for (const [id, range] of Object.entries(feature.modules || {})) {
      const dependency = context.manifests.get(id);
      if (!dependency || !semver.satisfies(dependency.version, range)) reasons.push('Requires ' + id + ' ' + range + '.');
      else if (context.states.get(id)?.state !== 'ready' && !(feature.actions?.[id] && ['streamerbot-required', 'verification-unavailable'].includes(context.states.get(id)?.state))) reasons.push('Waiting for ' + dependency.name + '.');
    }
    if (feature.streamerbot && !context.connected) reasons.push('Connect Streamer.bot.');
    if (feature.streamerbot && context.connected) {
      const requirements = feature.actions || { [manifest.id]: manifest.streamerbot.requiredActions || [] };
      for (const [owner, names] of Object.entries(requirements)) {
        const installed = context.manifests.get(owner);
        for (const name of names) {
          if (!installed) continue; // Missing/version-incompatible packages are reported above.
          if (![...installed.streamerbot.requiredActions, ...(installed.streamerbot.optionalActions || [])].includes(name)) reasons.push('Update ' + installed.name + ': action contract unavailable for ' + name + '.');
          else if (!context.actionStatus?.has(name)) reasons.push('Import action: ' + name + '.');
          else if (context.actionStatus.get(name) === false) reasons.push('Enable action: ' + name + '.');
          else if (context.actionStatus.get(name) !== true) reasons.push('Action enabled state not verified: ' + name + '.');
        }
      }
    }
    if (feature.service) {
      const service = context.services.get(manifest.id);
      if (!service?.pid || service.status !== 'running' || service.endpoint?.ready !== true) reasons.push('Start the module service.');
      else for (const field of feature.health || []) if (service.endpoint.details?.[field] !== true) reasons.push('Waiting for ' + field.replace(/([A-Z])/g, ' $1').toLowerCase() + '.');
    }
    return { id: feature.id, name: feature.name, available: reasons.length === 0, reasons };
  });
}
function actionReadiness(manifest, evaluated) {
 const rows=new Map((evaluated||[]).map(row=>[row.id,row]));const result={};
 for(const name of manifest.ui?.actions||[]){const scopes=(manifest.features||[]).filter(f=>f.streamerbot===true&&f.actions?.[manifest.id]?.includes(name));if(!scopes.length)continue;const checks=scopes.map(f=>rows.get(f.id));result[name]={available:checks.some(row=>row?.available===true),reasons:[...new Set(checks.flatMap(row=>row?.reasons||['Feature readiness not verified.']))]};if(result[name].available)result[name].reasons=[];}
 return result;
}
module.exports = { validateFeatures, featureAvailability, actionReadiness };
