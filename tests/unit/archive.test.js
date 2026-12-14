import { describe, expect, it } from 'vitest';
import {
  licenseInfo,
  normalizeArchiveDoc,
  parseRuntime,
  sanitizeTerms,
  toPlainText,
  isValidArchiveId,
  vetRule,
} from '@/lib/services/archive.service';

describe('archive normalisation', () => {
  it('only accepts public-domain / Creative Commons licences', () => {
    expect(licenseInfo('http://creativecommons.org/licenses/publicdomain/').label).toBe('Public domain');
    expect(licenseInfo('http://creativecommons.org/publicdomain/mark/1.0/').label).toBe('Public domain');
    expect(licenseInfo('https://creativecommons.org/publicdomain/zero/1.0/').label).toBe('CC0 · Public domain');
    expect(licenseInfo('http://creativecommons.org/licenses/by-nc-nd/3.0/').label).toBe('CC BY-NC-ND 3.0');
    expect(licenseInfo('http://creativecommons.org/licenses/by/4.0/').url).toMatch(/^https:/);
    expect(licenseInfo(undefined)).toBeNull();
    expect(licenseInfo('https://example.com/licenses/by/4.0')).toBeNull();
    expect(licenseInfo('All rights reserved')).toBeNull();
  });

  it('parses runtimes in every format the archive uses', () => {
    expect(parseRuntime('1:17:26')).toBe(77);
    expect(parseRuntime('01:12:40')).toBe(73);
    expect(parseRuntime('20:33')).toBe(21);
    expect(parseRuntime('73 min')).toBe(73);
    expect(parseRuntime('1h 30m')).toBe(90);
    expect(parseRuntime(['95 minutes'])).toBe(95);
    expect(parseRuntime('')).toBeNull();
    expect(parseRuntime('unknown')).toBeNull();
  });

  it('turns HTML descriptions into safe plain text', () => {
    expect(toPlainText('<p>Hello <b>world</b> &amp; friends<br>Line 2</p><script>x</script>')).toBe('Hello world & friends\nLine 2\nx');
    expect(toPlainText('&#39;quoted&#39; &#x41;')).toBe("'quoted' A");
    expect(toPlainText('a '.repeat(500), 50).length).toBeLessThanOrEqual(51);
  });

  it('strips query syntax from search terms', () => {
    expect(sanitizeTerms('night* OR (title:x) AND "dead"')).toBe('night title x dead');
    expect(sanitizeTerms('  Chaplin  ')).toBe('Chaplin');
    expect(sanitizeTerms(null)).toBe('');
  });

  it('validates identifiers', () => {
    expect(isValidArchiveId('Night.Of.The.Living.Dead_1080p')).toBe(true);
    expect(isValidArchiveId('../etc/passwd')).toBe(false);
    expect(isValidArchiveId('a/b')).toBe(false);
    expect(isValidArchiveId('')).toBe(false);
  });

  it('normalises a search doc and drops unlicensed items', () => {
    const film = normalizeArchiveDoc({
      identifier: 'his_girl_friday',
      title: 'His Girl Friday',
      year: 1940,
      runtime: '1:31:35',
      description: '<p>Screwball comedy.</p>',
      subject: ['comedy', 'Cary Grant', 'pdmovies', '1940s', 'Public Domain'],
      licenseurl: 'http://creativecommons.org/licenses/publicdomain/',
      downloads: 42,
    });
    expect(film).toMatchObject({
      id: 'his_girl_friday',
      title: 'His Girl Friday',
      year: 1940,
      runtime: 92,
      overview: 'Screwball comedy.',
      genres: ['Comedy', 'Cary Grant'],
      sourceUrl: 'https://archive.org/details/his_girl_friday',
    });
    expect(film.embedUrl).toMatch(/\/embed\/his_girl_friday$/);
    expect(normalizeArchiveDoc({ identifier: 'x', title: 'No licence' })).toBeNull();
  });

  it('does not trust licence labels on recent films', () => {
    const f = (title, year, licenseurl) => normalizeArchiveDoc({ identifier: 'x', title, year, licenseurl });
    const pd = 'http://creativecommons.org/publicdomain/zero/1.0/';
    const by = 'http://creativecommons.org/licenses/by/3.0/';
    expect(vetRule(f('His Girl Friday', 1940, 'http://creativecommons.org/licenses/publicdomain/'))).toBe(true);
    expect(vetRule(f('Haider ( 2014)', 2014, pd))).toBe(false);
    expect(vetRule(f('Some Indie Film', 2012, by))).toBe('check');
    expect(vetRule(f('Sita Sings the Blues', 2008, pd))).toBe(true);
    expect(vetRule(f('Big Buck Bunny - FULL HD 60 FPS', 2008, by))).toBe(true);
    expect(vetRule(f('Mystery Reel', undefined, pd))).toBe(false);
  });

  it('cleans upload junk from titles', () => {
    const f = normalizeArchiveDoc({ identifier: 'x', title: 'Rockstar ( 2011)', licenseurl: 'http://creativecommons.org/licenses/by/3.0/' });
    expect(f.title).toBe('Rockstar');
    expect(normalizeArchiveDoc({ identifier: 'y', title: 'Decay (2012) - The LHC Zombie Film [full film]', licenseurl: 'http://creativecommons.org/licenses/by/3.0/' }).title).toBe('Decay - The LHC Zombie Film');
  });
});
