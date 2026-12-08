(function(root) {
  'use strict';
  const make = (tag, text) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; return node; };
  const stateLabels = {
    ready: 'Module ready', broken: 'Package needs repair', incompatible: 'Companion update required',
    'missing-dependency': 'Required module missing', 'dependency-unavailable': 'Waiting for required modules',
    'streamerbot-required': 'Import actions into Streamer.bot', 'verification-unavailable': 'Connect Streamer.bot to check actions',
    'configuration-required': 'Configuration needed', unknown: 'Module readiness not checked'
  };
  function availability(row, services) {
    if (!row.installedVersion) return 'Not installed';
    if (row.compatible === false) return 'Not compatible';
    if (row.state !== 'ready') return stateLabels[row.state] || 'Module readiness not checked';
    if (row.hasService) {
      const service = services.find(s => s.manifest.id === row.id);
      if (!service) return 'Service readiness not checked';
      if (service.state.status !== 'running' || !service.state.pid) return service.state.status === 'error' ? 'Service error' : 'Service stopped';
      if (service.state.endpoint?.ready !== true) return 'Service unavailable';
      if (service.state.endpoint.configured === false) return 'Configuration needed';
      return 'Module service ready';
    }
    return 'Module ready';
  }
  const benefits = {
    'phone-deck': 'Control this module from your phone.',
    'universal-dock': 'Use these controls in a combined dock.',
    'universal-overlay': 'Show this module in a combined overlay.',
    'source-modules': 'Choose when this overlay appears.',
    'chat-routing': 'Use advanced chat routing.',
    'sound-player': 'Add sound playback.', video: 'Add video playback.',
    'named-timers': 'Add named timers.', countdown: 'Add a countdown.',
    'local-ai': 'Generate text with local AI.', spotify: 'Control Spotify playback.',
    cameras: 'Use your camera layout.', reactive: 'Include guest cameras.',
    'shoutout-clips': 'Play Twitch clips.', 'self-clips': 'Include your own clips.'
  };
  function benefit(row, phoneDeckBase) {
    if (phoneDeckBase && row.phoneDeck) return 'Add ' + row.name + ' controls to your phone.';
    return benefits[row.id] || '';
  }
  function problem(item, fallback) {
    if (item.integrationDetails?.host?.compatible === false) return 'Update Companion to use this module.';
    const messages = {
      broken: 'Reinstall this module. See Help if the problem continues.',
      incompatible: 'Update Companion to use this module.',
      'missing-dependency': 'Install the required module listed below.',
      'dependency-unavailable': 'Start or configure the required module listed below.',
      'streamerbot-required': 'Import this module’s actions into Streamer.bot, then refresh.',
      'verification-unavailable': 'Open Streamer.bot and check its WebSocket connection.',
      'configuration-required': 'Open controls to finish setup.'
    };
    if (messages[item.state]) return messages[item.state];
    if (item.service?.state?.status === 'conflict') return 'Another instance is using this service. Close it, then start this module.';
    if (item.service?.state?.status === 'error') return 'This service could not start. Try Start again, or see Help.';
    if (item.service?.state?.endpoint?.configured === false) return 'Open controls to finish setup.';
    return fallback ? 'This module needs attention. Check its controls or see Help.' : '';
  }
  function render(entry, item, services, developerTools, catalogue = false) {
    let ui = entry.integrations;
    if (!ui) {
      ui = { intro: make('p'), host: make('p'), note: make('p'), groups: new Map() };
      entry.info.replaceChildren(ui.intro, ui.host, ui.note); entry.info.classList.add('integration-info');
      for (const [id, title] of [['features', 'Feature availability'], ['required', 'Required modules'], ['optional', 'Optional integrations'], ['external', 'External setup']]) {
        const details = make('details'), summary = make('summary', title), message = make('p'), list = make('ul');
        details.className = 'integration-group'; details.dataset.group = id; details.open = id === 'required';
        details.append(summary, message, list); entry.info.append(details); ui.groups.set(id, { details, summary, message, list, rows: new Map() });
      }
      entry.integrations = ui;
    }
    const model = item.integrationDetails;
    ui.intro.textContent = catalogue ? 'By ' + item.author + ' · Installed: ' + (item.installedVersion || 'none')
      : item.standalone ? 'Standalone service; see its controls for setup.'
      : (item.requiredActions || []).length ? item.state === 'verification-unavailable' ? 'Connect Streamer.bot to check imported actions.' : item.missingActions?.length ? 'Import the supplied actions into Streamer.bot.' : 'Supplied Streamer.bot actions are present.' : 'No required Streamer.bot actions.';
    ui.host.textContent = model ? 'Companion: ' + model.host.range + (model.host.compatible === null ? '' : model.host.compatible ? ' · Compatible' : ' · Update required') : 'Refresh Companion for integration details.';
    const notes = [];
    if (model?.phoneDeckBase) notes.push('Phone Deck editing and pairing do not require OBS. OBS cards need an OBS connection; module cards check their own providers. These optional controls do not install or start modules, or add cards. Open Phone Deck to check individual controls, resources and connections.');
    if (model?.phoneDeck && !model.phoneDeckBase) notes.push('Optional Phone Deck controls are declared. Add cards yourself in Phone Deck; control readiness is checked there.');
    if (catalogue && model && !model.summaryKnown) notes.push('This older catalogue entry has no integration summary. Additional integrations and setup are unknown; see the module guide.');
    if (!catalogue && model && !model.summaryKnown) notes.push('Some integration metadata is unavailable. See the module guide for setup.');
    if (model?.unknownPhoneDeck) notes.push(model.unknownPhoneDeck + ' older catalogue entries have no Phone Deck integration summary; support is unknown.');
    ui.note.textContent = notes.join(' '); ui.note.hidden = !notes.length;
    ui.intro.hidden = !developerTools && !catalogue;
    ui.host.hidden = !developerTools;
    ui.note.hidden ||= !developerTools;
    for (const [id, group] of ui.groups) {
      let rows = (id === 'features' ? (catalogue ? model?.features || [] : item.features || []) : model?.[id] || []).filter(row => developerTools || row.id !== 'update-probe');
      if (!developerTools && id === 'required' && !catalogue) rows = rows.filter(row => availability(row, services) !== 'Module ready' && availability(row, services) !== 'Module service ready');
      group.details.hidden = !developerTools && (id === 'features' || id === 'external' || !rows.length);
      group.message.hidden = !developerTools;
      group.summary.textContent = ({ features: 'Feature availability', required: 'Required modules', optional: 'Optional integrations', external: 'External setup' })[id] + ' (' + rows.length + ')';
      if (!developerTools) group.summary.textContent = id === 'required' ? catalogue ? 'Included modules' : 'Needs setup' : 'Optional integrations';
      group.message.textContent = id === 'features' ? (rows.length ? 'Availability is checked separately for each feature. Individual controls still check their own requirements.' : 'Per-feature availability is not declared for this package.') : rows.length ? id === 'optional' ? 'Optional integrations do not block this module’s installation or base operation.' : id === 'external' ? 'Accounts, connections and software are configured separately; no module installation is implied.' : 'Required packages are included when you choose Install.' : id === 'required' ? 'No required module packages.' : id === 'optional' ? 'No optional module integrations declared.' : 'No additional external setup declared.';
      const active = new Set(rows.map(row => row.id));
      for (const [key, li] of group.rows) if (!active.has(key)) { li.remove(); group.rows.delete(key); }
      rows.forEach((row, index) => {
        let li = group.rows.get(row.id);
        if (!li) { li = make('li'); li.dataset.integrationId = row.id; group.rows.set(row.id, li); group.list.append(li); }
        let value;
        if (id === 'features') value = row.name + ' · ' + (catalogue ? 'Checked after installation' : row.available ? 'Requirements met' : row.reasons.join(' '));
        else if (id === 'external') value = row.name + ' · ' + (row.required ? 'Required setup' : 'Optional setup') + ' · ' + row.status + (row.hint ? ' · Legacy setup hint; see guide' : '');
        else {
          const installed = row.installedVersion ? 'Installed ' + row.installedVersion : 'Not installed';
          const compatibility = row.compatible === null ? 'Compatibility not checked' : row.compatible ? 'Version compatible' : 'Version incompatible';
          value = row.name + (row.range ? ' (' + row.range + ')' : '') + ' · ' + installed + ' · ' + compatibility + ' · ' + availability(row, services);
          if (row.source) value += ' · ' + row.source;
          if (row.phoneDeck) value += ' · Declared phone controls: ' + row.phoneDeck.controls.map(c => c.name).join(', ') + (row.catalogueOnly ? ' · Not verified in the installed package' : '');
        }
        if (!developerTools && id === 'optional') value = row.name + (benefit(row, model?.phoneDeckBase) ? ' — ' + benefit(row, model?.phoneDeckBase) : '') + (!row.installedVersion ? ' Not installed.' : '');
        if (!developerTools && id === 'required') value = row.name + (catalogue ? '' : !row.installedVersion ? ' — Install this module.' : row.compatible === false ? ' — Update this module.' : ' — ' + availability(row, services) + '. Open its controls.');
        if (li.textContent !== value) li.textContent = value;
        const current = group.list.children[index]; if (current !== li) group.list.insertBefore(li, current || null);
      });
    }
  }
  root.CompanionIntegrations = { render, availability, problem };
})(window);
