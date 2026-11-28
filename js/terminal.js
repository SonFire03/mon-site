/* Browser-local portfolio shell. Commands operate only on the public portfolio. */
(() => {
  'use strict';
  const form = document.getElementById('terminalForm');
  if (!form) return;
  const input = document.getElementById('terminalInput');
  const output = document.getElementById('terminalOutput');
  const scroll = document.getElementById('terminalScroll');
  const status = document.getElementById('terminalStatus');
  const shortcuts = document.getElementById('terminalShortcuts');
  const welcome = output.firstElementChild.cloneNode(true);
  const commands = ['help', 'whoami', 'projects', 'open', 'skills', 'experience', 'certs', 'contact', 'cv', 'github', 'theme', 'history', 'clear', 'pwd', 'ls', 'echo'];
  const aliases = { aide: 'help', about: 'whoami', projets: 'projects', certifications: 'certs' };
  const projects = [...document.querySelectorAll('.work-card')].map(card => {
    const link = card.querySelector('h3 a');
    const href = link.getAttribute('href');
    return {
      name: link.textContent.trim(), href,
      slug: href.split('/')[1],
      stack: card.querySelector('.work-meta').textContent.trim(),
      description: card.querySelector('.work-title').textContent.trim(),
    };
  });
  // Friendly aliases match project names rather than source-directory spelling.
  const projectAliases = { 'mini-soc': 'mini-soc-dashboard', iocvault: 'threat-intel-aggregator', dfir: 'dfir-case-manager', adb: 'adb-manager-pro', cloud: 'sofianecloud' };
  const history = [];
  let historyIndex = 0;
  let draft = '';
  let completionInput = null;
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function line(parent, text, className) { parent.append(el('p', text, className)); }
  function link(parent, label, href, download = false) {
    const a = el('a', label);
    a.href = href;
    if (download) a.download = '';
    parent.append(a);
    return a;
  }
  function entry(raw) {
    const block = el('div', undefined, 'terminal-entry');
    const prompt = el('p', undefined, 'terminal-prompt');
    prompt.append(el('span', 'sofiane@portfolio'), document.createTextNode(':~$ '), el('b', raw));
    block.append(prompt);
    output.append(block);
    while (output.children.length > 60) output.firstElementChild.remove();
    return block;
  }
  function scrollToInput() {
    // Scroll only the console; commands never steal the page's scroll position.
    scroll.scrollTop = scroll.scrollHeight;
  }
  function navigateSection(id) {
    const target = document.getElementById(id);
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    const heading = target.querySelector('h2');
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }
  function run(raw) {
    raw = raw.trim();
    if (!raw) return;
    history.push(raw);
    if (history.length > 50) history.shift();
    historyIndex = history.length;
    draft = '';
    input.value = '';
    completionInput = null;
    const [token, ...args] = raw.split(/\s+/);
    const cmd = aliases[token.toLowerCase()] || token.toLowerCase();
    const block = entry(raw);
    switch (cmd) {
      case 'help': {
        line(block, 'Commandes disponibles', 'terminal-result-title');
        const list = el('dl', undefined, 'terminal-command-list');
        const docs = { whoami: 'Profil et présentation', projects: 'Les projets et leurs liens', 'open <projet>': 'Ouvrir une étude de cas', skills: 'Compétences techniques', experience: 'Parcours professionnel', certs: 'Certifications vérifiables', contact: 'Accéder au formulaire', cv: 'Télécharger le CV', github: 'Profil GitHub', 'theme [light|dark]': 'Changer le thème', history: 'Historique de cette session', clear: 'Vider le terminal', 'echo <texte>': 'Afficher un texte' };
        for (const [name, description] of Object.entries(docs)) {
          const row = el('div'); row.append(el('dt', name), el('dd', description)); list.append(row);
        }
        block.append(list);
        line(block, 'Tab complète une commande. Les flèches ↑ et ↓ parcourent l’historique.', 'terminal-comment');
        break;
      }
      case 'whoami': block.append(welcome.cloneNode(true)); break;
      case 'ls':
      case 'projects': {
        line(block, `${projects.length} projets documentés`, 'terminal-result-title');
        const list = el('ul', undefined, 'terminal-project-list');
        projects.forEach(project => {
          const row = el('li'); link(row, project.name, project.href);
          row.append(el('span', project.stack));
          list.append(row);
        });
        block.append(list);
        line(block, 'Exemple : open ironaudit', 'terminal-comment');
        break;
      }
      case 'open': {
        const slug = args.join('-').toLowerCase();
        const project = projects.find(p => p.slug === (projectAliases[slug] || slug) || p.name.toLowerCase().replace(/\s+/g, '-') === slug);
        if (!project) {
          line(block, args.length ? `Projet introuvable : ${args.join(' ')}.` : 'Usage : open <projet>', 'terminal-error');
          line(block, 'Tapez projects pour voir les projets, ou utilisez Tab après open.');
        } else window.location.assign(project.href);
        break;
      }
      case 'skills': {
        for (const article of document.querySelectorAll('.expertise-grid article')) {
          line(block, article.querySelector('h3').textContent.trim(), 'terminal-result-title');
          line(block, [...article.querySelectorAll('.tag')].map(tag => tag.textContent.trim()).join(' / '));
        }
        link(block, 'Voir les compétences en détail', '#skills');
        break;
      }
      case 'experience': {
        for (const row of document.querySelectorAll('.experience>div')) line(block, row.textContent.replace(/\s+/g, ' ').trim());
        link(block, 'Voir le parcours', 'projet/timeline/index.html');
        break;
      }
      case 'certs': {
        for (const badge of document.querySelectorAll('.proof-badge')) {
          const row = el('p'); link(row, badge.querySelector('h3').textContent.trim(), badge.href); block.append(row);
        }
        link(block, 'Toutes les certifications', 'projet/certif/certifications.html');
        break;
      }
      case 'contact':
        line(block, 'Le formulaire de contact se trouve dans la section ci-dessous.');
        link(block, 'Accéder au formulaire', '#contact');
        navigateSection('contact');
        break;
      case 'cv': link(block, 'Télécharger le CV de Sofiane Dehimi (PDF)', 'assets/CV_Sofiane_Dehimi.pdf', true); break;
      case 'github': link(block, 'github.com/SonFire03', 'https://github.com/SonFire03'); break;
      case 'theme': {
        const current = document.documentElement.dataset.theme || 'dark';
        const next = args[0] || (current === 'dark' ? 'light' : 'dark');
        if (!['light', 'dark'].includes(next)) { line(block, 'Usage : theme light ou theme dark', 'terminal-error'); break; }
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('sd_theme', next); } catch { /* Theme still works without storage. */ }
        line(block, `Thème ${next === 'dark' ? 'sombre' : 'clair'} activé.`);
        break;
      }
      case 'history': history.forEach((value, i) => line(block, `${i + 1}  ${value}`)); break;
      case 'clear': output.replaceChildren(); break;
      case 'pwd': line(block, '/home/sofiane/portfolio'); break;
      case 'echo': line(block, args.join(' ')); break;
      default:
        line(block, `Commande inconnue : ${token}.`, 'terminal-error');
        line(block, 'Tapez help pour afficher les commandes disponibles.');
    }
    status.textContent = `Commande ${cmd} exécutée.`;
    scrollToInput();
  }
  form.addEventListener('submit', event => { event.preventDefault(); run(input.value); });
  shortcuts.addEventListener('click', event => {
    const button = event.target.closest('button[data-command]');
    if (!button) return;
    run(button.dataset.command);
    if (button.dataset.command !== 'contact') input.focus({ preventScroll: true });
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (historyIndex === history.length) draft = input.value;
      historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[historyIndex] || draft;
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = historyIndex === history.length ? draft : history[historyIndex];
    } else if (event.key === 'Tab' && !event.shiftKey && input.value.trim()) {
      const value = input.value.trimStart();
      const candidates = value.startsWith('open ')
        ? [...projects.map(p => `open ${p.slug}`), ...Object.keys(projectAliases).map(key => `open ${key}`)]
        : [...commands, ...Object.keys(aliases)];
      const matches = candidates.filter(candidate => candidate.startsWith(value.toLowerCase()));
      if (matches.length) {
        if (matches.length === 1) { event.preventDefault(); input.value = matches[0] + ' '; completionInput = null; }
        else if (completionInput !== value) {
          event.preventDefault();
          line(entry(value), matches.join('  '), 'terminal-comment');
          completionInput = value;
          scrollToInput();
        } else {
          // A second Tab leaves the input, preserving normal keyboard navigation.
          completionInput = null;
          return;
        }
      }
    } else if (event.key === 'Escape') input.blur();
  });
  form.hidden = false;
  shortcuts.hidden = false;
})();
