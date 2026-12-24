// Runs in the page world; the content loader reads only this readiness marker.
(function () {
    var missing = [];
    if (typeof window.checkHostLimit !== 'function') missing.push('checkHostLimit');
    if (typeof window.isNewSEI !== 'boolean') missing.push('isNewSEI');
    if (typeof window.getName !== 'function') missing.push('getName');
    if (typeof window.AmgProductivity !== 'object') missing.push('AmgProductivity');
    if (typeof window.jmespath === 'undefined') missing.push('jmespath');
    if (typeof window.DOMPurify === 'undefined') missing.push('DOMPurify');
    document.documentElement.setAttribute('data-amg-runtime', missing.length ? 'missing:' + missing.join(',') : 'ready');
})();
