/* Page-defined QA only. Call with the application's imported i18n module.
 * The temporary fixture is removed and language/focus/scroll are restored.
 * This file is not part of the published application or offline pack.
 */
export async function runI18nBrowserChecks(api) {
  if (!api) throw new Error('Pass the imported i18n module to runI18nBrowserChecks.');
  const checks = [];
  const check = (name, pass, details = '') => checks.push({name, pass: !!pass, ...(pass ? {} : {details})});
  const oldLanguage = api.getLanguage();
  const oldFocus = document.activeElement;
  const oldScroll = {x:window.scrollX,y:window.scrollY};
  const host = document.createElement('div');
  host.id = 'i18n-isolated-fixture';
  host.style.cssText = 'position:fixed;left:-200vw;top:0;width:320px;';
  document.body.append(host);
  try {
    await api.prepareLocale('te');
    api.addTranslations({
      'Browser source A':['ఒకటే','Mixed A','एक','Mixed A','Okate'],
      'Browser source B':['ఒకటే','Mixed B','एक','Mixed B','Okate'],
      'Browser choice':['ఎంపిక','Choice ఎంపిక','विकल्प','Choice चुनें','Enchukondi']
    });
    host.innerHTML = api.html('<p data-test="a">Browser source A</p><p data-test="b">Browser source B</p><button data-test="action" data-i18n="profile.saveChanges">Save changes</button><input data-test="input" value="Save" placeholder="Search" data-i18n-placeholder="search.portal"><textarea data-test="note">Save changes</textarea><select><option data-test="choice">Browser choice</option><option data-test="empty" value="">Browser choice</option></select><p data-test="user" class="user-content">Save</p><p data-test="client" class="ad-user-copy">Welcome back.</p><code data-test="code">Save + sqrt(2)</code><a data-test="link" href="/Save?term=Save" title="Save">Save</a><span data-test="status"></span>', 'settings');
    const find = id => host.querySelector('[data-test="' + id + '"]');
    const input = find('input');
    input.value = 'Student typed this';
    input.focus({preventScroll:true});
    input.setSelectionRange(3,9);
    check('two English phrases intentionally share one Telugu translation', find('a').textContent === 'ఒకటే' && find('b').textContent === 'ఒకటే');
    let clicks = 0;
    find('action').addEventListener('click', () => clicks++);
    for (const language of ['en','hi','te-en','hi-en','te-Latn','te']) {
      await api.prepareLocale(language);
      api.translateDOM(host, language, 'settings');
      check(language + ': semantic label', find('action').textContent === api.t('profile.saveChanges', {}, language));
      check(language + ': input state and selection', input.value === 'Student typed this' && input.selectionStart === 3 && input.selectionEnd === 9 && document.activeElement === input);
      check(language + ': textarea and option values', find('note').value === 'Save changes' && find('choice').value === 'Browser choice' && find('empty').value === '');
    }
    api.translateDOM(host, 'en', 'settings');
    check('ambiguous prelocalized phrases restore their own English originals', find('a').textContent === 'Browser source A' && find('b').textContent === 'Browser source B', find('a').textContent + ' / ' + find('b').textContent);
    find('action').click();
    check('language switches preserve event listeners', clicks === 1);
    check('user content and advertiser copy stay untouched', find('user').textContent === 'Save' && find('client').textContent === 'Welcome back.');
    check('formulas and destination URLs stay untouched', find('code').textContent === 'Save + sqrt(2)' && find('link').getAttribute('href') === '/Save?term=Save');
    const status = find('status');
    api.setMessage(status, 'tools.taskProgress', {done:2,total:5}, 'te');
    api.setText(status, 'Try again');
    api.translateDOM(host, 'hi');
    check('static replacement cannot resurrect an old progress message', status.textContent === api.t('action.tryAgain', {}, 'hi'), status.textContent);
    api.setMessage(status, 'profile.greeting', {name:'<img src=x onerror="window.__i18nUnsafe=1">'}, 'en');
    check('interpolated markup stays literal text', status.querySelector('img') === null && status.textContent.includes('<img src=x') && !window.__i18nUnsafe);
    check('rendered originals survive HTML serialization', host.querySelectorAll('[data-i18n-originals]').length > 0);
    return {pass:checks.every(item=>item.pass), checks};
  } catch (error) {
    check('unexpected fixture exception', false, String(error?.stack || error));
    return {pass:false,checks};
  } finally {
    host.remove();
    await api.prepareLocale(oldLanguage);
    api.applyLanguageMetadata(oldLanguage);
    if (oldFocus?.isConnected) oldFocus.focus({preventScroll:true});
    window.scrollTo(oldScroll.x,oldScroll.y);
  }
}
