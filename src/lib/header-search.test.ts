import { describe, expect, it } from 'vitest';
import {
  filterHeaderSearchResults,
  mapOrganizationResults,
  type HeaderSearchResult,
} from './header-search';

const organizationsResponse = {
  organizations: [
    {
      role: 'org_admin',
      organization: { id: 'org-1', name: 'Preview Test', slug: 'preview-test' },
    },
    {
      role: 'org_admin',
      organization: { id: 'org-1', name: 'Preview Test', slug: 'preview-test' },
    },
    {
      role: 'member',
      organization: { id: 'org-2', name: 'Zamir Oy', slug: 'zamir-oy' },
    },
  ],
};

const organizationResults = mapOrganizationResults(organizationsResponse, 'Organization');

describe('header search organizations', () => {
  it('maps nested organizations API response and removes duplicates', () => {
    expect(organizationResults).toHaveLength(2);
    expect(organizationResults[0]).toEqual({
      id: 'org-1',
      title: 'Preview Test',
      subtitle: 'preview-test',
      kind: 'Organization',
      href: '/settings',
    });
  });

  it.each([
    'Test',
    'test',
    'TEST',
    'TeSt',
    '  Test  ',
    'est',
    'view',
    'Preview Test',
    'Preview   Test',
    'preview-test',
  ])('returns Preview Test for query %s', (query) => {
    const results = filterHeaderSearchResults(organizationResults, query);
    expect(results.map((result) => result.title)).toContain('Preview Test');
  });

  it('does not return Preview Test for unrelated queries', () => {
    expect(filterHeaderSearchResults(organizationResults, 'xyz')).toEqual([]);
    expect(filterHeaderSearchResults(organizationResults, 'Zamir Test')).toEqual([]);
  });

  it('keeps existing project search working beside organizations', () => {
    const project: HeaderSearchResult = {
      id: 'project-1',
      title: 'Preview Smoke',
      subtitle: 'PSMOKE',
      kind: 'Project',
      href: '/projects/project-1',
    };
    const all = [...organizationResults, project];

    expect(filterHeaderSearchResults(all, 'Test').map((result) => result.title)).toEqual([
      'Preview Test',
    ]);
    expect(filterHeaderSearchResults(all, 'Smoke').map((result) => result.title)).toEqual([
      'Preview Smoke',
    ]);
    expect(filterHeaderSearchResults(all, 'PSMOKE').map((result) => result.title)).toEqual([
      'Preview Smoke',
    ]);
    expect(filterHeaderSearchResults(all, 'Preview').map((result) => result.title)).toEqual([
      'Preview Test',
      'Preview Smoke',
    ]);
  });

  it('respects the dropdown result limit', () => {
    const many: HeaderSearchResult[] = Array.from({ length: 12 }, (_, index) => ({
      id: `org-${index}`,
      title: `Test Organization ${index}`,
      subtitle: `test-organization-${index}`,
      kind: 'Organization',
      href: '/settings',
    }));

    expect(filterHeaderSearchResults(many, 'Test')).toHaveLength(10);
    expect(filterHeaderSearchResults(many, 'Test', 3)).toHaveLength(3);
  });
});