import { describe, it, expect } from 'vitest';
import { DICTS, pickLang, t } from '../src/i18n/index.js';

describe('texts', () => {
  it('both languages have the same keys and placeholders', () => {
    expect(Object.keys(DICTS.en).sort()).toEqual(Object.keys(DICTS.de).sort());
    const vars = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k in DICTS.de) expect([k, vars(DICTS.en[k])]).toEqual([k, vars(DICTS.de[k])]);
  });
  it('picks the language: address, stored choice, browser, English', () => {
    expect(pickLang({ search: '?lang=de', stored: 'en', browser: 'fr' })).toBe('de');
    expect(pickLang({ search: '', stored: 'en', browser: 'de-DE' })).toBe('en');
    expect(pickLang({ search: '', stored: null, browser: 'de-AT' })).toBe('de');
    expect(pickLang({ search: '', stored: null, browser: 'fr' })).toBe('en');
    expect(t('menu.play', null, 'de')).toBe('Spielen');
  });
});
