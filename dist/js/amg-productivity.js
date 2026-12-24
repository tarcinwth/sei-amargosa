/* SEI Pro Amargosa: process batches and navigation of loaded documents. */
(function () {
    'use strict';
    if (window.AmgProductivity) return;
    const VERSION = '1.6.5';
    const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const parse = html => new DOMParser().parseFromString(html, 'text/html');
    const formSelector = 'form[action*="procedimento_duplicar"], form#frmProcedimentoDuplicar';
    const errors = [];
    function diagnostic(code) {
        errors.push({ time: new Date().toISOString(), code });
        if (errors.length > 20) errors.shift();
        console.warn('[SEI Pro AMG]', code);
    }
    function readStore(key, fallback = null) {
        try { const value = sessionStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
        catch (_) { diagnostic('SESSION_READ'); return fallback; }
    }
    function writeStore(key, value) {
        try { sessionStorage.setItem(key, JSON.stringify(value)); }
        catch (_) { diagnostic('SESSION_WRITE'); }
    }
    function element(doc, tag, text, attrs = {}) {
        const node = doc.createElement(tag);
        if (text != null) node.textContent = text;
        Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
        return node;
    }
    function safeURL(value, base) {
        try {
            const url = new URL(value, base);
            return /^https?:$/.test(url.protocol) && url.origin === new URL(base).origin ? url : null;
        } catch (_) { return null; }
    }
    function processId(value, base) {
        const url = safeURL(value, base);
        return url && (url.searchParams.get('id_procedimento') || url.searchParams.get('id_protocolo'));
    }
    async function request(url, options = {}) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 90000);
        try {
            const response = await fetch(url, { credentials: 'same-origin', ...options, signal: controller.signal });
            if (!response.ok) throw new Error('O SEI n\u00e3o confirmou a opera\u00e7\u00e3o (HTTP ' + response.status + ').');
            // Older SEI installations still serve ISO-8859-1 pages.
            const contentType = response.headers.get('content-type') || '';
            const charset = /charset\s*=\s*["']?([^"',;\s]+)/i.exec(contentType);
            const bytes = await response.arrayBuffer();
            let html;
            let encoding = charset ? charset[1].toLowerCase() : 'utf-8';
            try {
                html = new TextDecoder(charset ? charset[1] : 'utf-8', { fatal: !charset }).decode(bytes);
            } catch (_) {
                // Invalid/absent charset must not discard a successful creation response.
                try { html = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
                catch (_) { html = new TextDecoder('windows-1252').decode(bytes); encoding = 'windows-1252'; }
            }
            const doc = parse(html);
            if (/login\.php/.test(response.url) || doc.querySelector('input[type="password"], #frmLogin')) {
                throw new Error('Sess\u00e3o expirada ou autentica\u00e7\u00e3o solicitada. Entre novamente no SEI.');
            }
            return { doc, html, url: response.url || url, encoding };
        } finally { clearTimeout(timer); }
    }
    // Parse navigation as data. Never append the server HTML or execute its scripts.
    function resultCandidate(response, originalId, seen) {
        const candidates = new Map();
        function add(value, label = '') {
            const url = safeURL(value.replace(/&amp;/g, '&').replace(/\\\//g, '/'), response.url);
            if (!url || !/^(procedimento_trabalhar|procedimento_visualizar)$/.test(url.searchParams.get('acao') || '')) return;
            const id = processId(url.href, response.url);
            if (id && /^\d+$/.test(id) && id !== originalId && !seen.has(id)) {
                const prior = candidates.get(id);
                candidates.set(id, { id, url: url.href, nr: label.trim() || (prior && prior.nr) || '' });
            }
        }
        add(response.url);
        response.doc.querySelectorAll('script:not([src])').forEach(script => {
            // Only literal location assignments/replacements, not arbitrary quoted links.
            const expression = /(?:\b(?:window\.|parent\.|top\.|self\.)*location(?:\.href)?\s*=\s*|\b(?:window\.|parent\.|top\.|self\.)*location\.(?:replace|assign)\s*\(\s*)["']([^"']+)["']/g;
            for (const match of script.textContent.matchAll(expression)) add(match[1]);
        });
        response.doc.querySelectorAll('meta[http-equiv]').forEach(meta => {
            if (normalize(meta.httpEquiv) === 'refresh') {
                const match = /url\s*=\s*["']?([^"']+)/i.exec(meta.content);
                if (match) add(match[1]);
            }
        });
        // Links alone can include related processes; they are not creation evidence.
        if (candidates.size !== 1) return null;
        const result = [...candidates.values()][0];
        const matchingLink = [...response.doc.querySelectorAll('a[href]')].find(a => processId(a.getAttribute('href'), response.url) === result.id);
        const number = (matchingLink ? matchingLink.textContent : response.doc.title).match(/\d{4,7}\.\d{4,8}\/\d{4}-\d{2}/);
        if (number) result.nr = number[0];
        return result;
    }
    function snapshot(form, submitter) {
        const data = new URLSearchParams();
        for (const [key, value] of new FormData(form)) {
            if (typeof value === 'string' && key !== 'amgQtdProcessos') data.append(key, value);
        }
        if (submitter && submitter.name) data.set(submitter.name, submitter.value || '');
        return data;
    }
    function refreshedPayload(fresh, original, originalForm) {
        const data = new URLSearchParams(original);
        // Refresh hidden server fields, preserving the user's document/recipient choices.
        const editable = new Set([...originalForm.elements].filter(el => el.type !== 'hidden').map(el => el.name));
        for (const input of fresh.querySelectorAll('input[type="hidden"][name]')) {
            const selection = /selecion|document|interessad|associa|relacion|itens|protocolo/i.test(input.name);
            if (!editable.has(input.name) && (!selection || !data.has(input.name))) data.set(input.name, input.value);
        }
        return data;
    }
    function ownerWindow(form) {
        let current = form.ownerDocument.defaultView;
        try { while (current.parent !== current && current.parent.location.origin === current.location.origin) current = current.parent; }
        catch (_) { /* Keep the nearest accessible frame. */ }
        return current;
    }
    function initDuplicate(context) {
        const doc = context && context.nodeType ? (context.nodeType === 9 ? context : context.ownerDocument) : document;
        const form = doc.querySelector(formSelector);
        if (!form || form.dataset.amgBatchBound) return;
        form.dataset.amgBatchBound = 'true';
        const panel = element(form.ownerDocument, 'section', null, { id: 'amgBoxDuplicarLote', class: 'amg-productivity-box' });
        const label = element(doc, 'label', 'N\u00famero de novas c\u00f3pias ', { for: 'amgQtdProcessos' });
        const count = element(doc, 'input', null, { id: 'amgQtdProcessos', type: 'number', min: '1', max: '100', step: '1', value: '1' });
        const info = element(doc, 'p', '', { 'aria-live': 'polite' });
        const start = element(doc, 'button', 'Criar c\u00f3pias', { type: 'button' });
        const report = element(doc, 'button', '\u00daltimo resultado', { type: 'button' });
        label.append(count); panel.append(label, info, start, report); form.prepend(panel);
        const summary = () => { info.textContent = count.validity.valid ? count.value + ' nova(s) c\u00f3pia(s). O processo original ser\u00e1 mantido.' : 'Informe um n\u00famero inteiro de 1 a 100.'; };
        count.addEventListener('input', summary); summary();
        function run(submitter) {
            if (!count.reportValidity() || !form.reportValidity()) return;
            startDuplicate(form, Number(count.value), submitter);
        }
        start.addEventListener('click', () => run(null));
        report.addEventListener('click', () => {
            const host = ownerWindow(form);
            if (host.__amgBatchRunning) return;
            const saved = readStore('amg:lastBatch');
            if (!saved) { info.textContent = 'Nenhum resultado registrado nesta sess\u00e3o.'; return; }
            showBatch(host.document, saved, false);
        });
        // Capture BEFORE the SEI button's inline onclick can submit or navigate.
        form.addEventListener('click', event => {
            const button = event.target.closest('button, input[type="submit"], input[type="button"], a');
            if (!button || panel.contains(button)) return;
            const action = normalize([button.id, button.name, button.value, button.textContent, button.getAttribute('onclick')].join(' '));
            if (!/duplicar|btnsalvar|onsubmitform/.test(action) && button.type !== 'submit') return;
            if (/cancelar|fechar/.test(action)) return;
            event.preventDefault(); event.stopImmediatePropagation(); run(button);
        }, true);
        form.addEventListener('submit', event => {
            event.preventDefault(); event.stopImmediatePropagation(); run(event.submitter);
        }, true);
    }
    function showBatch(doc, state, running) {
        const existing = doc.getElementById('amgModalDuplicarLote');
        if (existing) existing.remove();
        const overlay = element(doc, 'div', null, { id: 'amgModalDuplicarLote', class: 'amg-batch-overlay' });
        const dialog = element(doc, 'section', null, { class: 'amg-batch-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Duplica\u00e7\u00e3o de processos' });
        const title = element(doc, 'h2', 'Duplica\u00e7\u00e3o de processos');
        const status = element(doc, 'p', '', { 'aria-live': 'polite' });
        const progress = element(doc, 'progress', null, { max: String(state.total), value: '0', 'aria-label': 'C\u00f3pias confirmadas' });
        const list = element(doc, 'ol');
        const stop = element(doc, 'button', 'Parar ap\u00f3s a c\u00f3pia atual', { type: 'button' });
        const close = element(doc, 'button', 'Fechar', { type: 'button' });
        const copy = element(doc, 'button', 'Copiar resultado', { type: 'button' });
        const footer = element(doc, 'div', null, { class: 'amg-batch-footer' });
        footer.append(stop, copy, close); dialog.append(title, status, progress, list, footer); overlay.append(dialog); doc.body.append(overlay);
        close.disabled = running; stop.hidden = !running;
        close.addEventListener('click', () => overlay.remove());
        copy.addEventListener('click', async () => {
            const text = state.results.map((r, i) => `${i + 1}. ${r.status}: ${r.nr || r.message || r.id || ''}${r.url ? '\n' + r.url : ''}`).join('\n');
            try { await doc.defaultView.navigator.clipboard.writeText(text); copy.textContent = 'Copiado'; }
            catch (_) { const field = element(doc, 'textarea', text, { 'aria-label': 'Resultado para copiar' }); dialog.append(field); field.select(); }
        });
        const update = () => {
            const confirmed = state.results.filter(r => r.status === 'confirmado').length;
            progress.value = confirmed;
            status.textContent = state.message || `${confirmed} de ${state.total} c\u00f3pias confirmadas.`;
            list.replaceChildren();
            for (const result of state.results) {
                const item = element(doc, 'li', `${result.status}: ${result.nr || result.message || 'processo ' + result.id}`);
                if (result.url) {
                    const link = element(doc, 'a', ' Abrir processo', { href: result.url, target: '_blank', rel: 'noopener noreferrer' }); item.append(link);
                }
                list.append(item);
            }
        };
        update(); stop.focus();
        return { update, stop, finish() { update(); close.disabled = false; stop.hidden = true; close.focus(); } };
    }
    async function startDuplicate(form, total, submitter) {
        if (!Number.isInteger(total) || total < 1 || total > 100) return;
        const host = ownerWindow(form);
        if (host.__amgBatchRunning) return;
        host.__amgBatchRunning = true;
        const base = form.ownerDocument.location.href;
        const originalId = processId(base, base) || processId(form.action, base) || form.querySelector('[name="hdnIdProcedimento"]')?.value;
        const state = { total, originalId, results: [], started: new Date().toISOString(), message: 'Preparando o lote\u2026' };
        const ui = showBatch(host.document, state, true);
        const initial = snapshot(form, submitter);
        let stop = false;
        let posted = false;
        const beforeUnload = event => { event.preventDefault(); event.returnValue = ''; };
        host.addEventListener('beforeunload', beforeUnload);
        ui.stop.addEventListener('click', () => { stop = true; state.message = 'Parando ap\u00f3s a opera\u00e7\u00e3o em andamento\u2026'; ui.stop.disabled = true; ui.update(); });
        try {
            if (!originalId) throw new Error('N\u00e3o foi poss\u00edvel identificar o processo original. Nenhuma c\u00f3pia foi enviada.');
            const originURL = safeURL(base, base);
            if (!originURL || originURL.searchParams.get('acao') !== 'procedimento_duplicar') throw new Error('Abra a tela Duplicar Processo do SEI antes de iniciar.');
            const seen = new Set();
            for (let i = 1; i <= total && !stop; i++) {
                posted = false;
                state.message = `Preparando c\u00f3pia ${i} de ${total}\u2026`; ui.update();
                const fresh = await request(originURL.href);
                const freshForm = fresh.doc.querySelector(formSelector);
                if (!freshForm) throw new Error('O SEI n\u00e3o devolveu o formul\u00e1rio de duplica\u00e7\u00e3o. Confira a sess\u00e3o e as permiss\u00f5es.');
                const action = safeURL(freshForm.getAttribute('action') || fresh.url, fresh.url);
                if (!action || !/procedimento_duplicar/.test(action.searchParams.get('acao') || '')) throw new Error('Endere\u00e7o de duplica\u00e7\u00e3o n\u00e3o reconhecido.');
                if (processId(action.href, base) && processId(action.href, base) !== originalId) throw new Error('O formul\u00e1rio n\u00e3o corresponde ao processo original.');
                const freshId = freshForm.querySelector('[name="hdnIdProcedimento"]')?.value;
                if (freshId && freshId !== originalId) throw new Error('O formul\u00e1rio recebido pertence a outro processo. Nenhuma c\u00f3pia foi enviada.');
                const payload = refreshedPayload(freshForm, initial, form);
                if (stop) break;
                state.message = `Criando c\u00f3pia ${i} de ${total}\u2026`; ui.update();
                posted = true;
                writeStore('amg:lastBatch', { ...state, message: 'Opera\u00e7\u00e3o enviada. Confira o SEI se a p\u00e1gina tiver sido interrompida.' });
                const response = await request(action.href, { method: 'POST', body: payload });
                const result = resultCandidate(response, originalId, seen);
                if (!result) throw new Error('Resposta sem identifica\u00e7\u00e3o inequ\u00edvoca de um novo processo. Confira o SEI antes de repetir.');
                // Confirm the navigation target by GET, without executing a redirect in the live page.
                const confirmation = await request(result.url);
                const confirmedId = processId(confirmation.url, base);
                if (confirmedId !== result.id || confirmation.doc.querySelector(formSelector) || !confirmation.doc.querySelector('#ifrArvore, iframe[src*="procedimento_visualizar"], #divArvore, #frmProcedimentoTrabalhar')) {
                    throw new Error('O novo processo n\u00e3o p\u00f4de ser confirmado. Confira o SEI antes de repetir.');
                }
                const nr = confirmation.doc.title.match(/\d{4,7}\.\d{4,8}\/\d{4}-\d{2}/);
                if (nr) result.nr = nr[0];
                seen.add(result.id); state.results.push({ ...result, status: 'confirmado' });
                posted = false; writeStore('amg:lastBatch', state); ui.update();
            }
            const count = state.results.length;
            state.message = `${stop ? 'Lote interrompido' : 'Lote conclu\u00eddo'}: ${count} de ${total} c\u00f3pias confirmadas. O original foi mantido.`;
        } catch (error) {
            diagnostic(posted ? 'BATCH_UNCONFIRMED' : 'BATCH_PREPARATION');
            state.results.push({ status: posted ? 'precisa de confer\u00eancia' : 'falhou antes do envio', message: error.message });
            state.message = `Lote interrompido: ${state.results.filter(r => r.status === 'confirmado').length} de ${total} c\u00f3pias confirmadas. ${error.message}`;
        } finally {
            writeStore('amg:lastBatch', state); ui.finish();
            host.__amgBatchRunning = false; host.removeEventListener('beforeunload', beforeUnload);
        }
    }
    function treeRecords(doc) {
        const unique = new Map();
        doc.querySelectorAll('a[id^="anchor"][target]').forEach(anchor => {
            if (anchor.closest('#amgTreeTools') || /PASTA|Img/.test(anchor.id)) return;
            const text = anchor.textContent.trim();
            if (!text || !/visualizacao/i.test(anchor.target)) return;
            if (/^\d{4,7}\.\d{4,8}\/\d{4}-\d{2}/.test(text)) return;
            const iconAnchor = doc.getElementById(anchor.id.replace(/^anchor/, 'anchorImg'));
            if (!iconAnchor && !/[?&]id_documento=/.test(anchor.getAttribute('href') || '')) return;
            const image = iconAnchor && iconAnchor.querySelector('img');
            const src = image ? image.getAttribute('src') || '' : '';
            if (/pasta|processo/i.test(src)) return;
            const external = /pdf|externo|documento_(?:doc|xls|xlsx|docx|zip|png|jpg|jpeg)|arquivo/i.test(src);
            const internal = /interno|documento_gerado|documento_texto/i.test(src);
            const href = safeURL(anchor.getAttribute('href'), doc.location.href);
            unique.set(anchor.id, { anchor, text, href: href && href.href, kind: external ? 'externo' : internal ? 'interno' : 'outro', iconAnchor });
        });
        return [...unique.values()];
    }
    function numberLoadedDocuments(doc) {
        doc.querySelectorAll('.numericDocsPro').forEach(node => node.remove());
        treeRecords(doc).forEach((record, index) => {
            const badge = element(doc, 'span', '', { class: 'numericDocsPro', 'data-count': String(index + 1), title: 'Posi\u00e7\u00e3o entre os documentos carregados' });
            (record.iconAnchor || record.anchor).before(badge);
        });
    }
    function initTree(doc = document) {
        const root = doc.querySelector('#divArvore, #container');
        if (!root || doc.getElementById('amgTreeTools')) return;
        const key = 'amg:tree:' + (processId(doc.location.href, doc.location.href) || 'current');
        const saved = readStore(key, {}) || {};
        const panel = element(doc, 'section', null, { id: 'amgTreeTools', class: 'amg-productivity-box', 'aria-label': 'Buscar documentos carregados' });
        const search = element(doc, 'input', null, { type: 'search', placeholder: 'Nome ou n\u00famero SEI', 'aria-label': 'Buscar por nome ou n\u00famero SEI' });
        const filter = element(doc, 'select', null, { 'aria-label': 'Tipo de documento' });
        [['', 'Todos os tipos'], ['interno', 'Documentos internos'], ['externo', 'Arquivos externos'], ['outro', 'Outros / n\u00e3o identificado']].forEach(([value, text]) => filter.append(element(doc, 'option', text, { value })));
        const clear = element(doc, 'button', 'Limpar', { type: 'button' });
        const info = element(doc, 'p', '', { 'aria-live': 'polite' });
        const results = element(doc, 'ol', null, { class: 'amg-tree-results' });
        const diagnose = element(doc, 'button', 'Copiar diagn\u00f3stico', { type: 'button' });
        search.value = saved.query || ''; filter.value = saved.kind || '';
        panel.append(search, filter, clear, info, results, diagnose); root.before(panel);
        panel.hidden = true;
        const toggle = element(doc, 'button', '\uD83D\uDD0D', {
            id: 'amgTreeSearchToggle', type: 'button', title: 'Pesquisar documentos',
            'aria-label': 'Pesquisar documentos', 'aria-controls': 'amgTreeTools', 'aria-expanded': 'false'
        });
        function placeToggle() {
            const header = doc.getElementById('topmenu');
            const anchor = header && (header.querySelector('.iconFavoritePro') || header.querySelector('a[target*="Visualizacao"], a[target*="visualizacao"]'));
            if (anchor) { if (anchor.nextElementSibling !== toggle) anchor.after(toggle); }
            else if (!toggle.isConnected) panel.before(toggle);
        }
        placeToggle();
        function setOpen(open) {
            panel.hidden = !open; toggle.setAttribute('aria-expanded', String(open));
            if (open) search.focus(); else toggle.focus();
        }
        toggle.addEventListener('click', () => setOpen(panel.hidden));
        panel.addEventListener('keydown', event => {
            if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); }
        });
        // The favorites button can be inserted/replaced after the tree initializes.
        const headerObserver = new MutationObserver(placeToggle);
        headerObserver.observe(doc.getElementById('topmenu') || doc.body, { childList: true, subtree: true });
        let timer;
        function render() {
            const records = treeRecords(doc);
            const query = normalize(search.value);
            const matches = records.filter(r => normalize(r.text).includes(query) && (!filter.value || r.kind === filter.value));
            info.textContent = `${matches.length} de ${records.length} documentos carregados. Abra outras pastas para inclu\u00ed-las na busca.`;
            results.replaceChildren();
            if (query || filter.value) for (const record of matches) {
                const item = element(doc, 'li');
                const open = element(doc, 'button', record.text, { type: 'button', class: 'amg-tree-open' });
                open.addEventListener('click', () => record.anchor.click()); item.append(open);
                const copy = element(doc, 'button', 'Copiar n\u00ba', { type: 'button', 'aria-label': 'Copiar n\u00famero SEI de ' + record.text });
                copy.addEventListener('click', () => copyText(record.text.match(/\((\d+)\)\s*$/)?.[1] || record.text, copy)); item.append(copy);
                if (record.href) {
                    const link = element(doc, 'button', 'Copiar link', { type: 'button' });
                    link.addEventListener('click', () => copyText(record.href, link)); item.append(link);
                }
                results.append(item);
            }
            writeStore(key, { query: search.value, kind: filter.value });
        }
        async function copyText(text, button) {
            try { await doc.defaultView.navigator.clipboard.writeText(text); button.textContent = 'Copiado'; }
            catch (_) { const field = element(doc, 'textarea', text, { 'aria-label': 'Texto para copiar' }); panel.append(field); field.select(); }
        }
        search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 120); });
        filter.addEventListener('change', render);
        clear.addEventListener('click', () => { search.value = ''; filter.value = ''; render(); search.focus(); });
        diagnose.addEventListener('click', () => copyText(JSON.stringify({ extension: 'SEI Pro AMG', version: VERSION, loadedDocuments: treeRecords(doc).length, errors }, null, 2), diagnose));
        const observer = new MutationObserver(mutations => {
            if (!mutations.some(m => [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1 && (n.matches('a[id^="anchor"]') || n.querySelector('a[id^="anchor"]'))))) return;
            clearTimeout(timer); timer = setTimeout(() => {
                render();
                if (typeof window.verifyConfigValue === 'function' && window.verifyConfigValue('numerar_documentos')) numberLoadedDocuments(doc);
            }, 150);
        });
        observer.observe(root, { childList: true, subtree: true });
        doc.defaultView.addEventListener('pagehide', () => { observer.disconnect(); headerObserver.disconnect(); clearTimeout(timer); }, { once: true });
        render();
    }
    const processNumber = /\d+\.\d+\/\d{4}-\d{2}/;
    async function writeClipboard(doc, text) {
        try { await doc.defaultView.navigator.clipboard.writeText(text); return true; }
        catch (_) {
            const field = element(doc, 'textarea', text, { 'aria-hidden': 'true' });
            doc.body.append(field); field.select();
            const copied = doc.execCommand('copy');
            field.remove();
            return copied;
        }
    }
    // Two small icons beside the process number, next to the favourite star.
    function copyIcon(doc, id, icon, label) {
        const button = element(doc, 'button', null, { id, type: 'button', class: 'amg-copy-icon' });
        const glyph = element(doc, 'i', null, { class: icon, 'aria-hidden': 'true' });
        button.append(glyph);
        let timer;
        button.addEventListener('click', async () => {
            const copied = await writeClipboard(doc, button.dataset.value);
            glyph.className = copied ? 'fas fa-check' : 'fas fa-times';
            button.setAttribute('aria-label', copied ? label + ': copiado' : label + ': n\u00e3o copiou');
            clearTimeout(timer);
            timer = setTimeout(() => { glyph.className = icon; button.setAttribute('aria-label', label); }, 1500);
        });
        button.setAttribute('aria-label', label);
        return button;
    }
    function setCopyValue(doc, id, text) {
        const button = doc.getElementById(id);
        if (!button) return;
        button.dataset.value = text;
        button.title = button.getAttribute('aria-label') + ': ' + text;
        button.hidden = !text;
    }
    function initCopyIcons(doc = document) {
        const header = doc.getElementById('topmenu');
        const number = header && header.textContent.match(processNumber);
        if (!number || doc.getElementById('amgCopyNumber')) return;
        const place = doc.getElementById('amgTreeSearchToggle') || header.lastElementChild;
        place.after(
            copyIcon(doc, 'amgCopyNumber', 'far fa-copyright', 'Copiar n\u00famero do processo'),
            copyIcon(doc, 'amgCopyTitle', 'far fa-comment-dots', 'Copiar especifica\u00e7\u00e3o')
        );
        setCopyValue(doc, 'amgCopyNumber', number[0]);
        setCopyValue(doc, 'amgCopyTitle', '');
    }
    // The title arrives later, with the process data. The urgency mark is not part of it.
    function setProcessTitle(doc, description) {
        initCopyIcons(doc);
        setCopyValue(doc, 'amgCopyTitle', String(description || '').replace(/\(urgente\)/ig, '').replace(/\s+/g, ' ').trim());
    }
    // "Estou pagando": assigns the process to the current user with the SEI's own form,
    // so the name shows in the process list for the whole unit.
    // Who is logged in, among the people of the unit. Installations differ in where the login shows:
    // "SEI_<orgao>_<login>" in the cookie prefix, "Name (login/ORGAO)" or "Name - login/ORGAO" in the top bar.
    // Never guesses: with no exact match, or with a tie, the user is asked.
    function findMe(people, { prefixes = [], users = [] }) {
        const fits = (person, login) => prefixes.some(prefix => prefix.toLowerCase().endsWith('_' + login))
            || users.some(user => {
                const text = user.toLowerCase();
                for (let at = text.indexOf(login); at >= 0; at = text.indexOf(login, at + 1)) {
                    if (/^$|[\s(]/.test(text.charAt(at - 1)) && /^(?:[\/)@]|\s*$)/.test(text.slice(at + login.length))) return true;
                }
                return false;
            });
        const byLogin = people.filter(person => person.login && fits(person, person.login.toLowerCase()))
            .sort((a, b) => b.login.length - a.login.length);
        if (byLogin.length) return byLogin[0];
        const names = users.map(user => normalize(user.replace(/\s*(?:\(.*|-\s.*)$/, '')));
        const byName = people.filter(person => names.includes(normalize(person.name)));
        return byName.length === 1 ? byName[0] : null;
    }
    // The answer to "who are you?" is kept for that logged-in user only. When the page does not
    // show who that is, it lasts until the tab closes, because the computer may be shared.
    const chosenKey = 'amgClaimUser';
    function chosenLogin({ users = [] }, login) {
        try {
            const store = users.length ? localStorage : sessionStorage;
            const user = users.join('|');
            if (login) store.setItem(chosenKey, JSON.stringify({ user, login }));
            const saved = JSON.parse(store.getItem(chosenKey) || 'null');
            return saved && saved.user === user ? saved.login : null;
        } catch (_) { return login || null; }
    }
    async function readAssignment(url, identity) {
        const page = await request(url);
        const select = page.doc.querySelector('select#selAtribuicao, select[name="selAtribuicao"]');
        const form = select && select.closest('form');
        const action = form && safeURL(form.getAttribute('action') || page.url, page.url);
        if (!action) throw new Error('O SEI n\u00e3o devolveu a tela de atribui\u00e7\u00e3o.');
        const people = [...select.options].filter(option => /^\d+$/.test(option.value)).map(option => {
            const [login, ...name] = option.textContent.trim().split(' - ');
            return { id: option.value, login: login.trim(), name: name.join(' - ').trim() || login.trim() };
        });
        const chosen = chosenLogin(identity);
        const me = findMe(people, identity) || people.find(person => person.login === chosen) || null;
        const owner = people.find(person => person.id === select.value) || null;
        return { form, select, action, encoding: page.encoding, people, me, owner };
    }
    // The SEI reads forms as ISO-8859-1. Sending UTF-8 would corrupt accents in existing notes.
    const latinBytes = new Map([...new TextDecoder('windows-1252').decode(Uint8Array.from({ length: 256 }, (_, i) => i))].map((char, byte) => [char, byte]));
    function encodeForm(data, encoding) {
        if (/^utf-?8$/i.test(encoding)) return data.toString();
        const encode = text => [...text].flatMap(char => latinBytes.has(char) ? [latinBytes.get(char)] : [...`&#${char.codePointAt(0)};`].map(c => c.charCodeAt(0)))
            .map(byte => /[A-Za-z0-9*._-]/.test(String.fromCharCode(byte)) ? String.fromCharCode(byte) : '%' + byte.toString(16).toUpperCase().padStart(2, '0')).join('');
        return [...data].map(([key, value]) => encode(key) + '=' + encode(value)).join('&');
    }
    async function submitForm({ form, action, encoding }, field, value) {
        const data = new URLSearchParams();
        for (const [key, current] of new FormData(form)) if (typeof current === 'string') data.append(key, current);
        data.set(field, value);
        const submit = form.querySelector('button[type="submit"][name], input[type="submit"][name]')
            || form.ownerDocument.querySelector('button[type="submit"][name], input[type="submit"][name]');
        if (submit) data.set(submit.name, submit.value);
        await request(action.href, {
            method: 'POST', body: encodeForm(data, encoding),
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
    }
    // One line of the unit's note says who is paying and since when; the other lines are never touched.
    // The year has two digits because the note panel treats dd/mm/yyyy as a deadline.
    const payingLine = /^Pagando: (.+) \(([^()\s]+)\), (\d{2}\/\d{2}\/\d{2} \d{2}:\d{2})$/;
    const noteLimit = 499;
    async function readNote(url) {
        const page = await request(url);
        const area = page.doc.querySelector('textarea#txaDescricao');
        const form = area && area.closest('form');
        const action = form && safeURL(form.getAttribute('action') || page.url, page.url);
        if (!action) throw new Error('O SEI n\u00e3o devolveu a tela de anota\u00e7\u00f5es.');
        const lines = area.value.replace(/\r\n?/g, '\n').trim().split('\n');
        const match = lines.map(line => payingLine.exec(line.trim())).find(Boolean);
        return {
            form, action, encoding: page.encoding, field: area.name || 'txaDescricao',
            others: lines.filter(line => !payingLine.test(line.trim())).join('\n').trim(),
            payer: match ? { name: match[1], login: match[2].toLowerCase(), since: match[3] } : null
        };
    }
    async function writePayer(url, person) {
        const note = await readNote(url);
        const now = new Date();
        const two = number => String(number).padStart(2, '0');
        const line = person && `Pagando: ${person.name.replace(/[()\n]/g, ' ').trim()} (${person.login}), ${two(now.getDate())}/${two(now.getMonth() + 1)}/${two(now.getFullYear() % 100)} ${two(now.getHours())}:${two(now.getMinutes())}`;
        const text = [line, note.others].filter(Boolean).join('\n');
        if (person && text.length > noteLimit) throw new Error('A anota\u00e7\u00e3o do processo est\u00e1 cheia. O hor\u00e1rio n\u00e3o foi gravado.');
        await submitForm(note, note.field, text.replace(/\n/g, '\r\n'));
        const saved = await readNote(url);
        const confirmed = person ? saved.payer && saved.payer.login === person.login.toLowerCase() : !saved.payer;
        if (!confirmed || saved.others !== note.others) throw new Error('O SEI n\u00e3o confirmou a anota\u00e7\u00e3o. Confira o texto dela.');
        return saved;
    }
    function initClaim(doc, { url, noteUrl, identity = () => ({}), readOnOpen = true, onNote = () => {} }) {
        // Lives in the existing "Atribuicao" panel of the tree.
        const panel = doc.querySelector('.panelDadosArvore[data-type="responsaveis"] .infoDadosArvore');
        const link = url && safeURL(url, doc.location.href);
        const noteLink = noteUrl && safeURL(noteUrl, doc.location.href);
        if (!panel || !link || doc.getElementById('amgClaim')) return;
        const row = element(doc, 'div', null, { id: 'amgClaim' });
        const text = element(doc, 'span', '', { class: 'amg-claim-text', role: 'status' });
        const claim = element(doc, 'button', 'Estou pagando', { type: 'button', title: 'Coloca o seu nome e o hor\u00e1rio neste processo' });
        const finish = element(doc, 'button', 'Terminei', { type: 'button', title: 'Tira o aviso de pagamento. O processo continua no seu nome' });
        const cancel = element(doc, 'button', 'Cancelar', { type: 'button' });
        const who = element(doc, 'select', null, { 'aria-label': 'Quem \u00e9 voc\u00ea?' });
        row.append(text, who, claim, finish, cancel); panel.append(row);
        const buttons = [claim, finish, cancel];
        let askedAbout = null; // person the user was warned about
        let busy = false;
        function show(message, { button = 'Estou pagando', asking = false, paying = false } = {}) {
            text.textContent = message; text.hidden = !message;
            claim.textContent = button; claim.hidden = !button;
            finish.hidden = !paying; cancel.hidden = !asking; who.hidden = true;
        }
        async function read() {
            const [assignment, note] = await Promise.all([readAssignment(link.href, identity()), noteLink ? readNote(noteLink.href) : null]);
            const { me, owner } = assignment;
            const payer = note && note.payer;
            return { assignment, me, owner, payer, mine: Boolean(me && owner && owner.id === me.id), paying: Boolean(me && payer && payer.login === me.login.toLowerCase()) };
        }
        function showState({ owner, payer, mine, paying }) {
            askedAbout = null;
            if (payer && paying && mine) show('Pagando: voc\u00ea, desde ' + payer.since, { button: '', paying: true });
            else if (payer) show('Pagando: ' + payer.name + ', desde ' + payer.since + (owner && normalize(owner.name) !== normalize(payer.name) ? '. No nome de ' + (mine ? 'voc\u00ea' : owner.name) : ''));
            else if (mine) show('Com voc\u00ea', { button: noteLink ? 'Estou pagando' : '' });
            else show(owner ? 'Com ' + owner.name : '');
        }
        async function run(work) {
            if (busy) return;
            busy = true; buttons.forEach(button => { button.disabled = true; });
            try { await work(); }
            catch (error) {
                diagnostic('CLAIM'); askedAbout = null;
                show(error.name === 'AbortError' ? 'O SEI demorou a responder.' : error.message, { button: 'Tentar de novo' });
            } finally { busy = false; buttons.forEach(button => { button.disabled = false; }); }
        }
        const refresh = () => run(async () => showState(await read()));
        claim.addEventListener('click', () => run(async () => {
            if (!who.hidden) {
                if (!who.value) return;
                chosenLogin(identity(), who.value);
            }
            // Read again: someone may have taken it since the page was opened.
            const current = await read();
            const { me, owner, payer, mine, paying } = current;
            if (!me) {
                show('Quem \u00e9 voc\u00ea?', { button: 'Confirmar', asking: true });
                who.replaceChildren(element(doc, 'option', 'Escolha seu usu\u00e1rio', { value: '' }),
                    ...current.assignment.people.map(person => element(doc, 'option', person.login + ' - ' + person.name, { value: person.login })));
                who.hidden = false;
                return;
            }
            if (mine && (paying || !noteLink)) return showState(current);
            const warning = payer && !paying ? { id: 'pagando:' + payer.login + payer.since, text: payer.name + ' est\u00e1 pagando desde ' + payer.since }
                : owner && !mine ? { id: owner.id, text: 'Est\u00e1 com ' + owner.name } : null;
            if (warning && askedAbout !== warning.id) {
                askedAbout = warning.id;
                return show(warning.text + '. Trocar para voc\u00ea?', { button: 'Trocar', asking: true });
            }
            if (!mine) {
                await submitForm(current.assignment, current.assignment.select.name || 'selAtribuicao', me.id);
                const saved = await readAssignment(link.href, identity());
                if (!saved.owner || saved.owner.id !== me.id) throw new Error('O SEI n\u00e3o confirmou a troca. Confira a atribui\u00e7\u00e3o.');
            }
            if (noteLink) { await writePayer(noteLink.href, me); onNote(); }
            showState(await read());
        }));
        finish.addEventListener('click', () => run(async () => {
            const current = await read();
            // Never remove the mark of a colleague who took over meanwhile.
            if (current.paying) { await writePayer(noteLink.href, null); onNote(); }
            showState(current.paying ? await read() : current);
        }));
        cancel.addEventListener('click', refresh);
        show('\u2026', { button: '' });
        if (readOnOpen) refresh(); else show('');
    }
    window.AmgProductivity = { initDuplicate, startDuplicate, initTree, initCopyIcons, setProcessTitle, initClaim, numberLoadedDocuments, resultCandidate, refreshedPayload, treeRecords, diagnostic, version: VERSION };
})();
