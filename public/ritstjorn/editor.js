(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORE = 'sosialisturin-editor-v1';
  const THEME = 'sosialisturin-editor-theme';
  const kinds = ['Tíðindi', 'Ástøði', 'Lesarabrøv', 'Poddvarp'];
  const textFields = ['title', 'description', 'author', 'date', 'slug', 'section', 'image', 'tags', 'timestamp', 'mediaUrl', 'duration', 'body'];
  const fields = [...textFields, 'kind', 'featured'];
  const day = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const slugify = input => input.toLowerCase().replace(/ð/g, 'd').replace(/æ/g, 'ae').replace(/ø/g, 'o')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 130).replace(/-+$/g, '');
  const validSlug = value => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 130;
  const validDay = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
  const validTimestamp = value => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value) &&
    validDay(value.slice(0, 10)) && Number.isFinite(Date.parse(value));
  const blank = () => ({ id: id(), updatedAt: new Date().toISOString(), kind: 'Tíðindi', title: '', description: '',
    date: day(), timestamp: '', author: 'Sosialisturin', section: '', slug: '', autoSlug: true,
    image: '', tags: '', featured: false, mediaUrl: '', duration: '', body: '' });
  const cleanDraft = input => {
    const d = blank();
    if (!input || typeof input !== 'object') return d;
    for (const key of textFields) if (typeof input[key] === 'string') d[key] = input[key];
    if (kinds.includes(input.kind)) d.kind = input.kind;
    if (typeof input.id === 'string' && input.id) d.id = input.id;
    if (typeof input.updatedAt === 'string' && Number.isFinite(Date.parse(input.updatedAt))) d.updatedAt = input.updatedAt;
    d.autoSlug = input.autoSlug !== false;
    d.featured = input.featured === true;
    if (!validDay(d.date)) d.date = day();
    if (d.autoSlug) d.slug = slugify(d.title);
    return d;
  };
  let storageProblem = false;
  let otherTab = false;
  let state;
  try {
    const raw = localStorage.getItem(STORE);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && (!Array.isArray(parsed.drafts) || parsed.version !== 1)) throw new Error('Unsupported draft storage');
    if (parsed?.drafts.length) {
      const unique = new Set();
      const drafts = parsed.drafts.map(cleanDraft).filter(d => !unique.has(d.id) && unique.add(d.id));
      state = { version: 1, drafts, activeId: drafts.some(d => d.id === parsed.activeId) ? parsed.activeId : drafts[0].id };
    }
  } catch (error) {
    storageProblem = true;
    console.warn('Could not read locally stored drafts', error);
  }
  if (!state) {
    const d = blank();
    state = { version: 1, drafts: [d], activeId: d.id };
  }
  const current = () => state.drafts.find(d => d.id === state.activeId);
  let noticeTimer;
  const notice = message => {
    $('notice').textContent = message;
    $('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 6500);
  };
  function save() {
    if (otherTab || storageProblem) {
      $('save-status').textContent = otherTab ? 'Broytt í øðrum fleti — tak niður eina avritsfílu' : 'Ikki goymt — tak niður eina avritsfílu';
      return;
    }
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
      $('save-status').textContent = 'Goymt á hesi eind';
    } catch (error) {
      $('save-status').textContent = 'Ikki goymt — tak niður eina avritsfílu';
      storageProblem = true;
      notice('Útkastið kundi ikki goymast. Tak niður .md fyri at varðveita tað.');
      console.warn('Could not save draft', error);
    }
  }
  window.addEventListener('storage', e => {
    if (e.key === STORE || e.key === null) {
      otherTab = true;
      $('save-status').textContent = 'Broytt í øðrum fleti — tak niður eina avritsfílu';
      notice('Útkøstini eru broytt í einum øðrum fleti. Tak niður tína grein og endurles síðuna, áðrenn tú heldur fram.');
    }
  });
  const label = d => d.title.trim() || 'Nýggj grein';
  const formatDate = date => {
    if (!validDay(date)) return date || '—';
    const months = ['januar','februar','mars','apríl','mai','juni','juli','august','september','oktober','november','desember'];
    const [y, m, d] = date.split('-').map(Number);
    return d + '. ' + months[m - 1] + ' ' + y;
  };
  const shortDate = date => validDay(date) ? date.slice(8,10) + '.' + date.slice(5,7) + '.' : '—';
  function renderList() {
    const container = $('drafts');
    container.replaceChildren();
    for (const d of state.drafts.slice().sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'draft-item';
      button.setAttribute('aria-current', String(d.id === state.activeId));
      const title = document.createElement('span');
      title.className = 'draft-title';
      title.textContent = label(d);
      const meta = document.createElement('span');
      meta.className = 'draft-meta';
      const category = document.createElement('span');
      category.textContent = d.kind;
      const date = document.createElement('span');
      date.textContent = shortDate(d.date);
      meta.append(category, date);
      button.append(title, meta);
      button.addEventListener('click', () => {
        if (d.id === state.activeId) return;
        state.activeId = d.id;
        fillForm();
        save();
        render();
      });
      container.append(button);
    }
  }
  function fillForm() {
    const d = current();
    for (const key of fields) {
      if (key === 'featured') $(key).checked = d.featured;
      else $(key).value = d[key];
    }
    syncCategory();
    $('more').open = !!(d.image || d.tags || d.timestamp || d.featured || d.section || d.kind === 'Poddvarp');
  }
  function syncCategory() {
    const d = current();
    $('section-field').hidden = d.kind === 'Lesarabrøv';
    $('podcast-fields').hidden = d.kind !== 'Poddvarp';
    if (d.kind === 'Poddvarp') $('more').open = true;
  }
  const yamlString = value => JSON.stringify(String(value)).replace(/[\u0085\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4,'0'));
  function markdown(d) {
    const category = d.kind === 'Lesarabrøv' ? 'Ástøði' : d.kind;
    const section = d.kind === 'Lesarabrøv' ? 'Lesarabrøv' : d.section.trim();
    const tags = [...new Set(d.tags.split(/\r?\n/).map(s => s.trim()).filter(Boolean))];
    const lines = [
      '---',
      'title: ' + yamlString(d.title.trim()),
      'description: ' + yamlString(d.description.trim()),
      'date: ' + yamlString(d.timestamp.trim() || d.date),
      'category: ' + yamlString(category)
    ];
    if (section) lines.push('section: ' + yamlString(section));
    lines.push('author: ' + yamlString(d.author.trim() || 'Sosialisturin'), 'featured: ' + String(d.featured));
    if (d.image.trim()) lines.push('image: ' + yamlString(d.image.trim()));
    if (d.kind === 'Poddvarp' && d.mediaUrl.trim()) lines.push('mediaUrl: ' + yamlString(d.mediaUrl.trim()));
    if (d.kind === 'Poddvarp' && d.duration.trim()) lines.push('duration: ' + yamlString(d.duration.trim()));
    lines.push('tags: [' + tags.map(yamlString).join(', ') + ']', '---');
    return lines.join('\n') + '\n\n' + d.body + (d.body.endsWith('\n') ? '' : '\n');
  }
  // Marked's output is untrusted: copy only allowed nodes and reviewed attributes from an inert template.
  // Never run raw HTML, embedded frames or external images while editing a draft.
  const allowed = new Set(['A','P','BR','HR','H1','H2','H3','H4','H5','H6','STRONG','B','EM','I','DEL','S','U','BLOCKQUOTE',
    'UL','OL','LI','PRE','CODE','TABLE','THEAD','TBODY','TR','TH','TD','SUP','SUB','KBD','DETAILS','SUMMARY','DIV','SPAN','FIGURE','FIGCAPTION']);
  const blocked = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','SVG','MATH','VIDEO','AUDIO','SOURCE','LINK','META','BASE','TEMPLATE']);
  function safeLink(raw) {
    try {
      const url = new URL(raw, 'https://sosialistur.info/');
      if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return url.href;
    } catch {}
    return null;
  }
  function sanitize(node) {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent || '');
    if (node.nodeType !== Node.ELEMENT_NODE || blocked.has(node.tagName)) return null;
    if (node.tagName === 'IMG') {
      const src = node.getAttribute('src') || '';
      const alt = node.getAttribute('alt') || 'Mynd';
      // Public, root-relative image paths can be previewed; third-party and draft uploads stay unloaded.
      if (src.startsWith('/') && !src.startsWith('//') && !src.includes('\\')) {
        try {
          const url = new URL(src, location.origin);
          if (url.origin === location.origin) {
            const img = document.createElement('img');
            img.alt = alt;
            img.loading = 'lazy';
            img.referrerPolicy = 'no-referrer';
            img.src = url.href;
            img.addEventListener('error', () => {
              const fallback = document.createElement('span');
              fallback.className = 'image-placeholder';
              fallback.textContent = alt + ' — ' + src;
              img.replaceWith(fallback);
            }, { once: true });
            return img;
          }
        } catch {}
      }
      const fallback = document.createElement('span');
      fallback.className = 'image-placeholder';
      fallback.textContent = alt + (src ? ' — ' + src : '');
      return fallback;
    }
    if (node.tagName === 'INPUT' && node.getAttribute('type') === 'checkbox') {
      return document.createTextNode(node.hasAttribute('checked') ? '☑ ' : '☐ ');
    }
    const result = allowed.has(node.tagName) ? document.createElement(node.tagName.toLowerCase()) : document.createDocumentFragment();
    if (node.tagName === 'A') {
      const href = safeLink(node.getAttribute('href') || '');
      if (href && node.getAttribute('href')) { result.href = href; result.target = '_blank'; result.rel = 'noopener noreferrer'; }
      const title = node.getAttribute('title');
      if (title) result.title = title;
    }
    if (node.tagName === 'OL' && /^\d+$/.test(node.getAttribute('start') || '')) result.start = Number(node.getAttribute('start'));
    for (const child of node.childNodes) {
      const item = sanitize(child);
      if (item) result.append(item);
    }
    return result;
  }
  let lastPreviewBody = null;
  function paintBody(body) {
    if (body === lastPreviewBody) return;
    lastPreviewBody = body;
    const container = $('preview-body');
    container.replaceChildren();
    if (!body.trim()) {
      const p = document.createElement('p');
      p.className = 'placeholder';
      p.textContent = 'Greinin sæst her, so hvørt tú skrivar.';
      container.append(p);
      return;
    }
    try {
      const template = document.createElement('template');
      template.innerHTML = window.marked.parse(body, { gfm: true, breaks: false, async: false });
      for (const child of template.content.childNodes) {
        const node = sanitize(child);
        if (node) container.append(node);
      }
    } catch (error) {
      container.textContent = body;
      console.warn('Preview could not be formatted', error);
    }
  }
  function render() {
    const d = current();
    $('current-heading').textContent = label(d);
    $('preview-category').textContent = d.kind === 'Lesarabrøv' ? 'Ástøði · Lesarabrøv' : [d.kind, d.section.trim()].filter(Boolean).join(' · ');
    $('preview-title').textContent = d.title.trim() || 'Heiti á greinini';
    $('preview-description').textContent = d.description.trim() || (d.title.trim() ? '' : 'Stutt lýsing av greinini');
    $('preview-description').hidden = !!d.title.trim() && !d.description.trim();
    $('preview-author').textContent = d.author.trim() || 'Sosialisturin';
    $('preview-date').textContent = formatDate(d.date);
    $('preview-duration').textContent = d.duration.trim();
    $('preview-duration').hidden = !(d.kind === 'Poddvarp' && d.duration.trim());
    $('audio-note').hidden = !(d.kind === 'Poddvarp' && d.mediaUrl.trim());
    paintBody(d.body);
    $('markdown-output').textContent = markdown(d);
    const words = d.body.trim() ? d.body.trim().split(/\s+/u).length : 0;
    $('counts').textContent = words + ' orð · ' + Array.from(d.body).length + ' tekn';
    renderList();
  }
  function changed(key) {
    const d = current();
    if (key === 'featured') d.featured = $(key).checked;
    else d[key] = $(key).value;
    if (key === 'slug') d.autoSlug = false;
    if (key === 'title' && d.autoSlug) {
      d.slug = slugify(d.title);
      $('slug').value = d.slug;
    }
    if (key === 'kind') syncCategory();
    if (key === 'date' && d.timestamp && d.timestamp.slice(0,10) !== d.date) {
      d.timestamp = '';
      $('timestamp').value = '';
      notice('Neyva útgávutíðin er ruddað, tí dagfestingin er broytt.');
    }
    d.updatedAt = new Date().toISOString();
    save();
    render();
  }
  function createDraft(d = blank()) {
    state.drafts.push(d);
    state.activeId = d.id;
    fillForm();
    save();
    render();
    setView(window.innerWidth < 900 ? 'edit' : 'split');
    $('title').focus();
  }
  for (const key of fields) {
    const field = $(key);
    field.addEventListener(key === 'kind' || key === 'featured' || key === 'date' ? 'change' : 'input', () => changed(key));
  }
  $('article-form').addEventListener('submit', event => event.preventDefault());
  $('new-draft').addEventListener('click', () => createDraft());
  $('auto-slug').addEventListener('click', () => {
    const d = current();
    d.autoSlug = true; d.slug = slugify(d.title); $('slug').value = d.slug;
    d.updatedAt = new Date().toISOString(); save(); render();
  });
  $('slug').addEventListener('blur', () => {
    const d = current();
    const value = slugify(d.slug.replace(/\.md$/i,''));
    if (value !== d.slug) { $('slug').value = value; changed('slug'); }
  });
  $('delete-draft').addEventListener('click', () => $('delete-dialog').showModal());
  $('cancel-delete').addEventListener('click', () => $('delete-dialog').close());
  $('confirm-delete').addEventListener('click', () => {
    $('delete-dialog').close();
    state.drafts = state.drafts.filter(d => d.id !== state.activeId);
    if (!state.drafts.length) state.drafts.push(blank());
    state.activeId = state.drafts.slice().sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))[0].id;
    fillForm(); save(); render();
    notice('Útkast strikað.');
  });
  const viewButtons = [...document.querySelectorAll('[data-view]')].filter(el => el.tagName === 'BUTTON');
  function setView(view) {
    $('panes').dataset.view = view;
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  for (const button of viewButtons) button.addEventListener('click', () => setView(button.dataset.view));
  for (const button of document.querySelectorAll('button[data-preview]')) button.addEventListener('click', () => {
    const source = button.dataset.preview === 'source';
    $('article-preview').hidden = source;
    $('source-preview').hidden = !source;
    for (const b of document.querySelectorAll('button[data-preview]')) b.setAttribute('aria-pressed', String(b === button));
  });
  function theme(value) {
    document.documentElement.dataset.theme = value;
    $('theme').setAttribute('aria-label', value === 'dark' ? 'Skift til ljóst' : 'Skift til myrkt');
    $('theme').setAttribute('aria-pressed', String(value === 'dark'));
  }
  let preferred;
  try { preferred = localStorage.getItem(THEME) || localStorage.getItem('sosialisturin-theme'); } catch {}
  theme(preferred === 'dark' || preferred !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  $('theme').addEventListener('click', () => {
    const value = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    theme(value);
    try { localStorage.setItem(THEME,value); } catch {}
  });
  function format(type) {
    const editor = $('body');
    let start = editor.selectionStart, end = editor.selectionEnd;
    const selected = editor.value.slice(start,end);
    let insert, selectStart, selectEnd;
    if (['h2','bullet','number','quote'].includes(type)) {
      start = editor.value.lastIndexOf('\n', Math.max(-1,start-1))+1;
      const lineEnd = editor.value.indexOf('\n', end);
      end = lineEnd === -1 ? editor.value.length : lineEnd;
      const lines = editor.value.slice(start,end).split('\n');
      const prefixes = {h2:'## ',bullet:'- ',quote:'> '};
      insert = lines.map((line,i) => (type === 'number' ? (i+1)+'. ' : prefixes[type]) + line).join('\n');
      selectStart = selectEnd = start+insert.length;
    } else {
      const options = {
        bold:['**',selected || 'tekst','**'], italic:['*',selected || 'tekst','*'],
        link:['[',selected || 'slóðartekst','](https://)'], image:['![',selected || 'myndarlýsing','](/mynd.webp)'],
        code:['`',selected || 'kota','`'], rule:['','\n\n---\n\n','']
      };
      const [before,middle,after] = options[type];
      insert = before+middle+after;
      selectStart = start+before.length;
      selectEnd = selectStart+middle.length;
      if (type === 'rule' || (selected && ['bold','italic','code'].includes(type))) selectStart = selectEnd = start+insert.length;
    }
    editor.focus();
    editor.setRangeText(insert,start,end,'end');
    editor.setSelectionRange(selectStart,selectEnd);
    changed('body');
  }
  for(const button of document.querySelectorAll('[data-format]')){
    button.addEventListener('mousedown', e => e.preventDefault());
    button.addEventListener('click', () => format(button.dataset.format));
  }
  $('body').addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && ['b','i'].includes(e.key.toLowerCase())) {
      e.preventDefault(); format(e.key.toLowerCase() === 'b' ? 'bold' : 'italic');
    }
  });
  function validated() {
    const d = current();
    const error = (key,message) => {
      if ($('panes').dataset.view === 'preview') setView('edit');
      if (['timestamp','image','mediaUrl','duration'].includes(key)) $('more').open = true;
      $(key).focus(); notice(message); return false;
    };
    if (!d.title.trim()) return error('title','Skriva eitt heiti, áðrenn tú tekur greinina niður.');
    if (!validDay(d.date)) return error('date','Vel eina gilda dagfesting.');
    if (d.timestamp.trim() && (!validTimestamp(d.timestamp.trim()) || d.timestamp.trim().slice(0,10) !== d.date)) return error('timestamp','Neyva útgávutíðin skal vera ISO-tíð við tíðarøki og samsvara við dagfestingina.');
    if (!validSlug(d.slug)) return error('slug','Skriva eitt fílunavn við smáum bókstavum, tølum og bindistrikum.');
    return true;
  }
  $('download').addEventListener('click', () => {
    if (!validated()) return;
    const d = current();
    const url = URL.createObjectURL(new Blob([markdown(d)], { type:'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = d.slug + '.md';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice('Markdown-fílan er klár: ' + d.slug + '.md');
  });
  $('copy').addEventListener('click', async () => {
    const text = markdown(current());
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const input = document.createElement('textarea');
        input.value = text; input.className = 'sr-only'; document.body.append(input); input.select();
        const ok = document.execCommand('copy'); input.remove();
        if (!ok) throw new Error('Clipboard unavailable');
      }
      notice('Markdown avritað.');
    } catch { notice('Avriting miseydnaðist. Tak niður .md í staðin.'); }
  });
  // This deliberately accepts the flat YAML subset used in the repository (scalars,
  // wrapped/folded text and string arrays). Unsupported YAML is rejected, never silently dropped.
  const keys = new Set(['title','description','date','category','section','author','featured','image','mediaUrl','duration','tags']);
  function unquote(s) {
    s = s.trim();
    if (s.startsWith('"')) {
      try { const result = JSON.parse(s); if (typeof result === 'string') return result; } catch {}
      throw new Error('Ókend tvífalt hermd YAML-linja: ' + s.slice(0,55));
    }
    if (s.startsWith("'")) {
      if (s.length < 2 || !s.endsWith("'")) throw new Error('Óliðug herming í YAML.');
      return s.slice(1,-1).replace(/''/g,"'");
    }
    if (/^[&*!\[{]|^(?:null|~)$/i.test(s)) throw new Error('Ókent YAML-virði: ' + s.slice(0,55));
    return s.replace(/\s+#.*$/, '').trim();
  }
  function array(s) {
    s = s.trim();
    if (!s.startsWith('[') || !s.endsWith(']')) throw new Error('tags skal vera ein listi.');
    s = s.slice(1,-1).trim();
    if (!s) return [];
    const items = [];
    let start = 0, quote = '';
    for (let i=0;i<s.length;i++) {
      const c = s[i];
      if (quote === '"' && c === '\\') { i++; continue; }
      if (quote === "'" && c === "'" && s[i+1] === "'") { i++; continue; }
      if (quote) { if (c === quote) quote = ''; continue; }
      if (c === '"' || c === "'") quote = c;
      else if(c === ',') { items.push(unquote(s.slice(start,i))); start=i+1; }
    }
    if (quote) throw new Error('Óliðug herming í tags.');
    if (s.slice(start).trim()) items.push(unquote(s.slice(start)));
    return items;
  }
  function parseHeader(lines) {
    const result = {};
    let i = 0;
    while (i < lines.length) {
      const line = lines[i++];
      if (!line.trim() || /^\s*#/.test(line)) continue;
      const match = /^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/.exec(line);
      if (!match) throw new Error('Ókend YAML-linja: ' + line.slice(0,55));
      const [,key, raw] = match;
      if (!keys.has(key)) throw new Error('Ókent teigarnavn: ' + key + '. Fílan er ikki broytt.');
      if (Object.hasOwn(result,key)) throw new Error('Teigurin er tvífaldur: ' + key);
      const tail = [];
      while (i < lines.length && (/^\s+\S/.test(lines[i]) || !lines[i].trim())) tail.push(lines[i++]);
      while (tail.length && !tail[tail.length-1].trim()) tail.pop();
      if (key === 'tags') {
        if (raw.trim().startsWith('[')) result[key]=array([raw,...tail].join(' '));
        else if (!raw.trim() && tail.every(l => /^\s*-\s+/.test(l))) result[key]=tail.map(l => unquote(l.replace(/^\s*-\s+/,'')));
        else throw new Error('tags skal vera ein YAML-listi.');
      } else if (key === 'featured') {
        if (tail.length || !/^(?:true|false)$/i.test(raw.trim())) throw new Error('featured skal vera true ella false.');
        result[key] = raw.trim().toLowerCase() === 'true';
      } else if (/^[>|][+-]?$/.test(raw.trim())) {
        const indent = Math.min(...tail.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
        const values = tail.map(l => l.trim() ? l.slice(indent) : '');
        result[key] = raw.trim().startsWith('>') ? values.map((l,j) => l + (j < values.length-1 ? (l && values[j+1] ? ' ' : '\n') : '')).join('').trimEnd() : values.join('\n');
      } else {
        result[key] = unquote([raw, ...tail.map(l => l.trim())].join(' '));
      }
    }
    return result;
  }
  function parseFile(content, filename) {
    content = content.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const d = blank();
    const lines = content.split('\n');
    if (lines[0].trim() === '---') {
      const close = lines.findIndex((l,i) => i>0 && l.trim() === '---' && /^---\s*$/.test(l));
      if (close === -1) throw new Error('Frontmatter endar ikki við ---.');
      const info = parseHeader(lines.slice(1,close));
      if (!['Tíðindi','Ástøði','Poddvarp'].includes(info.category)) throw new Error('Ókendur bólkur: ' + (info.category || '(eingin)'));
      if (typeof info.title !== 'string' || typeof info.description !== 'string') throw new Error('title og description skulu vera tekstteigar.');
      if (!(validDay(info.date) || validTimestamp(info.date))) throw new Error('Ógild dagfesting: ' + info.date);
      d.kind = info.category === 'Ástøði' && info.section === 'Lesarabrøv' ? 'Lesarabrøv' : info.category;
      d.date = info.date.slice(0,10);
      d.timestamp = info.date.length > 10 ? info.date : '';
      for (const key of ['title','description','author','section','image','mediaUrl','duration']) if (typeof info[key] === 'string') d[key] = info[key];
      if (d.kind === 'Lesarabrøv') d.section = '';
      d.tags = (info.tags || []).join('\n');
      d.featured = info.featured === true;
      d.body = lines.slice(close+1).join('\n').replace(/^\n/,'');
    } else {
      d.body = content;
      d.title = filename.replace(/\.(md|markdown)$/i,'').replace(/-/g,' ');
    }
    const filenameSlug = filename.replace(/\.(md|markdown)$/i,'');
    d.slug = validSlug(filenameSlug) ? filenameSlug : slugify(filenameSlug || d.title);
    d.autoSlug = false;
    return d;
  }
  $('import-button').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', async () => {
    const file = $('import-file').files?.[0];
    $('import-file').value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { notice('Fílan er ov stór (mest 5 MB).'); return; }
    try {
      const draft = parseFile(await file.text(),file.name);
      createDraft(draft);
      notice('Greinin er innlisin sum nýtt útkast.');
    } catch (error) {
      notice('Innlesing miseydnaðist: ' + error.message);
    }
  });
  fillForm();
  if (innerWidth < 900) setView('edit');
  save();
  render();
})();
