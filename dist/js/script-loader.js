// One registry per extension/frame; page scripts are ready only after their load event.
(function () {
    if (window.seiProScriptLoader) return;
    var requests = new Map();
    var core;
    var runtime = typeof browser === 'undefined' ? chrome.runtime : browser.runtime;
    function raw(file) {
        var url = runtime.getURL(file);
        if (requests.has(url)) return requests.get(url);
        var pending = new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.charset = 'utf-8';
            script.src = url;
            script.async = false;
            script.onload = function () { resolve(); };
            script.onerror = function () { reject(new Error('Falha ao carregar ' + file)); };
            (document.head || document.documentElement).appendChild(script);
        });
        requests.set(url, pending);
        return pending;
    }
    function ready() {
        if (!core) {
            var hasJQuery = Array.from(document.scripts).some(function (s) {
                return /jquery(?:-[0-9.]+)?(?:.min)?\.js/i.test(s.src) && !/^(chrome|moz)-extension:/.test(s.src);
            });
            core = hasJQuery ? Promise.resolve() : raw('js/lib/jquery-3.4.1.min.js');
            ['js/lib/jmespath.min.js', 'js/lib/purify.min.js',
             'js/lib/disable-amd.js', 'js/lib/moment.min.js',
             'js/lib/moment-duration-format.min.js', 'js/lib/moment-weekday-calc.js',
             'js/lib/restore-amd.js', 'js/amg-productivity.js', 'js/sei-functions-pro.js', 'js/amg-runtime-ready.js'].forEach(function (file) {
                core = core.then(function () { return raw(file); });
            });
            core = core.then(function () {
                var state = document.documentElement.getAttribute('data-amg-runtime');
                if (state !== 'ready') throw new Error('Funções compartilhadas indisponíveis: ' + state);
            });
        }
        return core;
    }
    window.seiProScriptLoader = function (path, callback) {
        var file = path.replace(runtime.getURL(''), '').split('?')[0];
        // All injected modules use the shared functions in the PAGE world.
        var pending = ready().then(function () { return raw(file); });
        if (callback) pending = pending.then(callback);
        pending.catch(function (error) { console.error('[SEI Pro AMG]', error); });
        return pending;
    };
})();
function loadScriptSafe(path, callback) {
    return window.seiProScriptLoader(path, callback);
}
