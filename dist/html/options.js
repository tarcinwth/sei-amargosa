// Tela de configurações. Abre de três jeitos: dentro do SEI (janela sobre a página),
// pelo ícone da extensão e em uma aba própria.
var embedded = window.parent !== window && new URLSearchParams(location.search).has('janela');
var savedConfig = '';  // última versão gravada, para saber se há algo a salvar
var loaded = false;

/* ---------- Ler a tela ---------- */

function readField(field) {
    if (field.type === 'checkbox') return field.checked;
    if (field.value === '') return undefined;
    return field.type === 'number' ? parseInt(field.value, 10) : field.value;
}
function readGeneral() {
    return $('#options-functions [data-name]').get().map(function (field) {
        return { name: field.dataset.name, value: readField(field) };
    }).filter(function (setting) { return setting.value !== undefined; });
}
// Uma conexão sem nenhum texto preenchido é só o formulário em branco.
function isBlankProfile(table) {
    return !$(table).find('input.input-config-pro').get().some(function (field) { return field.value.trim() !== ''; });
}
function readProfiles() {
    return $('.options-table').get().filter(function (table) { return !isBlankProfile(table); }).map(function (table) {
        var profile = {};
        $(table).find('.input-config-pro').each(function () { profile[$(this).attr('data-name-input')] = $(this).val(); });
        return profile;
    });
}
function readConfig() {
    return JSON.stringify(readProfiles().concat({ configGeral: readGeneral() }));
}
function findInvalid() {
    var number = $('#options-functions input[type="number"]').get().find(function (field) { return !field.checkValidity(); });
    if (number) return { field: number, message: 'Use um número inteiro de ' + number.min + ' a ' + number.max + '.' };
    var name = $('.options-table').get().filter(function (table) { return !isBlankProfile(table); }).map(function (table) {
        return $(table).find('[data-name-input="baseName"]').get(0);
    }).find(function (field) { return field.value.trim() === ''; });
    return name ? { field: name, message: 'Dê um nome para a conexão.' } : null;
}

/* ---------- Preencher a tela ---------- */

function fillGeneral(settings) {
    settings.forEach(function (setting) {
        var field = document.getElementById('itemConfigGeral_' + setting.name);
        if (!field || setting.value === null) return;
        if (setting.name === 'newdocsigilo') {
            // O SEI grava "id|...|nome". O valor inteiro é mantido para não perder o nome ao salvar.
            var parts = String(setting.value).split('|');
            if (parts.length < 3) return;
            $(field).append($('<option>', { value: setting.value, text: parts[2] }));
        }
        if (field.type === 'checkbox') field.checked = setting.value === true;
        else field.value = setting.value;
    });
}
function fillProfiles(profiles) {
    profiles.forEach(function (profile, index) {
        if (index > 0) addProfile();
        var table = $('.options-table').eq(index);
        $.each(profile, function (name, value) {
            table.find('.input-config-pro[data-name-input="' + name + '"]').val(value);
        });
        var type = profile.spreadsheetId ? 'sheets' : !profile.KEY_USER && profile.CLIENT_ID ? 'googleapi' : 'api';
        table.find('.sca-conexaoTipo').val(type);
        changeConexaoTipo(table.find('.sca-conexaoTipo'), type);
    });
    if (!profiles.length) changeConexaoTipo($('.sca-conexaoTipo').first());
}
function restoreOptions() {
    chrome.storage.sync.get({ dataValues: '' }, function (items) {
        var config = [];
        try { config = items.dataValues ? JSON.parse(items.dataValues) : []; } catch (error) { console.error(error); }
        fillProfiles(jmespath.search(config, '[?baseName]') || []);
        fillGeneral(jmespath.search(config, '[*].configGeral | [0]') || []);
        updateDependents();
        savedConfig = readConfig();
        loaded = true;
    });
}
// Opções que só fazem sentido com outra ligada ficam escondidas.
function updateDependents() {
    $('[data-depende]').each(function () {
        this.hidden = !document.getElementById('itemConfigGeral_' + this.dataset.depende).checked;
    });
    if (!$('#itemConfigGeral_uploaddocsexternos').prop('checked')) $('#itemConfigGeral_sortbeforeupload').prop('checked', false);
    // Hipótese legal: só para documento restrito e se houver uma definida no SEI.
    var isPublic = $('#itemConfigGeral_newdocnivel').prop('checked');
    if (isPublic) $('#itemConfigGeral_newdocsigilo').val('');
    if (isPublic || $('#itemConfigGeral_newdocsigilo option').length < 2) $('#newDoc_sigilo').prop('hidden', true);
}

/* ---------- Salvar ---------- */

function showBar(state, message) {
    $('#barraSalvar').attr('data-estado', state).prop('hidden', state === 'nada');
    $('#mensagem').text(message || '');
    $('#descartar').prop('hidden', state !== 'pendente' && state !== 'fechar').text(state === 'fechar' ? 'Sair sem salvar' : 'Descartar');
    $('#salvar').prop('hidden', state !== 'pendente' && state !== 'fechar');
    $('#atualizar').prop('hidden', !(state === 'salvo' && embedded));
    $('#dispensar').prop('hidden', state !== 'salvo' && state !== 'erro').text(state === 'salvo' && embedded ? 'Depois' : 'Entendi');
}
function hasChanges() { return loaded && readConfig() !== savedConfig; }
function onEdit() {
    updateDependents();
    if (hasChanges()) showBar('pendente', 'Você tem alterações para salvar.');
    else showBar('nada');
}
function store(text, done) {
    chrome.storage.sync.set({ dataValues: text }, function () {
        if (chrome.runtime.lastError) showBar('erro', 'Não foi possível salvar. As configurações anteriores foram mantidas.');
        else done();
    });
}
function saveOptions(done) {
    var invalid = findInvalid();
    if (invalid) {
        showSection($(invalid.field).closest('.secao').attr('id'));
        $(invalid.field).addClass('inputError').trigger('focus').one('input', function () { $(this).removeClass('inputError'); });
        showBar('pendente', invalid.message);
        return;
    }
    var text = readConfig();
    store(text, function () { savedConfig = text; done(); });
}
function showSaved() {
    showBar('salvo', embedded ? 'Salvo. As mudanças aparecem quando a página do SEI for atualizada.' : 'Salvo. Atualize a página do SEI para ver as mudanças.');
}

/* ---------- Cópia das configurações ---------- */

function loadFile() {
    var file = document.getElementById('selectFiles').files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (event) {
        var result;
        try {
            result = JSON.parse(event.target.result);
            if (!validAmgConfig(result)) throw new Error('invalid');
        } catch (error) {
            showBar('erro', 'Este arquivo não é uma cópia das configurações. Nada foi alterado.');
            return;
        }
        store(JSON.stringify(result), function () {
            sessionStorage.setItem('copiaCarregada', '1');
            location.reload();
        });
    };
    reader.readAsText(file);
}

function validAmgConfig(value) {
    return Array.isArray(value) && value.every(function (entry) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
        if (Object.prototype.hasOwnProperty.call(entry, 'configGeral')) {
            return Array.isArray(entry.configGeral) && entry.configGeral.every(function (setting) {
                return setting && typeof setting.name === 'string' && Object.prototype.hasOwnProperty.call(setting, 'value');
            });
        }
        return typeof entry.baseName === 'string';
    });
}

function downloadFile() {
    var url = URL.createObjectURL(new Blob([savedConfig], { type: 'application/json;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = 'configuracoes-sei.json';
    link.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

/* ---------- Conexões ---------- */

function addProfile() {
    var index = $('.options-table').length;
    var table = $('.options-table').first().clone();
    table.find('input.input-config-pro').val('');
    table.add(table.find('.option-ref')).each(function () {
        if (this.id) this.id = this.id.replace(/-0$/, '-' + index);
        if (this.htmlFor) this.htmlFor = this.htmlFor.replace(/-0$/, '-' + index);
    });
    table.appendTo('#options-profile');
    changeConexaoTipo(table.find('.sca-conexaoTipo'));
    return table;
}
function passUpdate(this_) {
    var _this = $(this_);
    var _parent = _this.closest('td');
    var show = _parent.find('input[type="text"].passReveal');
    var pass = _parent.find('input[type="password"].passReveal');
    var type = _this.attr('type');
    if (type == 'text') {
        pass.val(show.val());
    } else if (type == 'password') {
        show.val(pass.val());
    }
}
function changeConexaoTipo(this_, type) {
    var _this = $(this_);
    var _parent = _this.closest('table');
    var mode = type || _this.val();
    if (mode == 'sheets') {
        _parent.find('tr.sheets').show();
        _parent.find('tr.api').hide().find('input').val('');
    } else if (mode == 'api') {
        _parent.find('tr.sheets').hide().find('input').val('');
        _parent.find('tr.api').show();
    } else if (mode == 'googleapi') {
        _parent.find('tr.sheets').not('.clientid').hide().find('input').val('');
        _parent.find('tr.api').show();
        _parent.find('tr.clientid').show();
        _parent.find('tr.api.keyuser').hide();
    }
}
function passReveal(this_){
    var _this = $(this_);
    var _parent = _this.closest('td');
    var show = _parent.find('input[type="text"].passReveal'),
        pass = _parent.find('input[type="password"].passReveal'),
        showing = show.is(":visible"),
        from = showing ? show : pass,
        to = showing ? pass : show;
    from.hide();
    to.val(from.val()).show();
    _this.attr('class', showing ? 'option-ref passRevealBtn fas fa-eye' : 'option-ref passRevealBtn fas fa-eye-slash');
}

/* ---------- Seções e busca ---------- */

function plain(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function showSection(id) {
    if (!$('.secao').is(function () { return this.id === id; })) id = $('.secao').first().attr('id');
    $('#busca').val('');
    $('body').removeClass('buscando');
    $('.fora').removeClass('fora');
    $('#semResultado').prop('hidden', true);
    $('.secao').each(function () { $(this).toggleClass('ativa', this.id === id); });
    $('nav a').each(function () {
        if ($(this).attr('href') === '#' + id) $(this).attr('aria-current', 'true'); else $(this).removeAttr('aria-current');
    });
    $('main').scrollTop(0);
}
function search() {
    var words = plain($('#busca').val()).split(/\s+/).filter(Boolean);
    if (!words.length) return showSection($('.secao.ativa').attr('id'));
    $('body').addClass('buscando');
    $('nav a').removeAttr('aria-current');
    $('.opcao').each(function () {
        var text = plain($(this).find('.texto').text() + ' ' + $(this).closest('.grupo').find('h3').text());
        $(this).toggleClass('fora', !words.every(function (word) { return text.indexOf(word) !== -1; }));
    });
    // Só contam as opções que podem aparecer: as escondidas não são resultado.
    var available = function (scope) { return $(scope).find('.opcao').not('.fora, .oculta, .lab, [hidden]').length > 0; };
    $('.grupo, .secao').each(function () { $(this).toggleClass('fora', !available(this)); });
    $('#semResultado').prop('hidden', $('.secao').not('.fora').length > 0);
    $('main').scrollTop(0);
}

/* ---------- Janela dentro do SEI ---------- */

function tellSei(action) { window.parent.postMessage({ seiAmargosa: action }, '*'); }
function askToClose() {
    if (hasChanges()) showBar('fechar', 'Salvar as alterações antes de sair?');
    else tellSei('fechar');
}
function setNamePage() {
    var manifest = chrome.runtime.getManifest();
    document.title = 'Configurações | ' + manifest.short_name;
    $('.name-space').text(manifest.short_name);
    $('#versao').text('versão ' + manifest.version);
    $('a.manual').each(function () { $(this).attr('href', manifest.homepage_url + $(this).attr('href')); });
    if (chrome.extension && chrome.extension.getViews && chrome.extension.getViews({ type: 'popup' }).indexOf(window) !== -1) $('body').addClass('popup');
}

$(function () {
    setNamePage();
    restoreOptions();
    showSection(location.hash.slice(1));

    $('nav a').on('click', function (event) {
        event.preventDefault();
        showSection($(this).attr('href').slice(1));
    });
    $('#busca').on('input', search);
    $('main').on('input change', '[data-name], .input-config-pro', onEdit);

    $('#salvar').on('click', function () {
        saveOptions(showSaved);
    });
    $('#descartar').on('click', function () {
        if ($('#barraSalvar').attr('data-estado') === 'fechar') tellSei('fechar');
        else location.reload();
    });
    $('#atualizar').on('click', function () { tellSei('atualizar'); });
    $('#dispensar').on('click', function () { showBar(hasChanges() ? 'pendente' : 'nada', 'Você tem alterações para salvar.'); });

    $('#export').on('click', function () { saveOptions(function () { showBar('nada'); downloadFile(); }); });
    $('#import').on('click', function () { $('#selectFiles').val('').trigger('click'); });
    $('#selectFiles').on('change', loadFile);

    $('#new').on('click', function () { addProfile().find('input').first().trigger('focus'); });
    $('#options-profile')
        .on('change', '.sca-conexaoTipo', function () { changeConexaoTipo(this); onEdit(); })
        .on('click', '.passRevealBtn', function () { passReveal(this); })
        .on('input', '.passReveal', function () { passUpdate(this); onEdit(); })
        .on('click', '.removeProfile', function () {
            var table = $(this).closest('table');
            if (this.id.indexOf('sca-upProfile') === 0) table.prev('table').before(table);
            else if (this.id.indexOf('sca-downProfile') === 0) table.next('table').after(table);
            else if ($('.options-table').length > 1) table.remove();
            else table.find('input.input-config-pro').val('');
            onEdit();
        });

    if (sessionStorage.getItem('copiaCarregada')) {
        sessionStorage.removeItem('copiaCarregada');
        showSaved();
    }
    if (embedded) {
        $('#fechar').prop('hidden', false).on('click', askToClose);
        window.addEventListener('message', function (event) {
            if (event.source === window.parent && event.data && event.data.seiAmargosa === 'pedir-fechar') askToClose();
        });
        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            if ($('#busca').val()) showSection($('.secao.ativa').attr('id')); else askToClose();
        });
        tellSei('pronto');
    }
});
