import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');

describe('GitHub templates', () => {
  test('issue templates include bug_report.yml and config.yml', () => {
    const bugPath = join(root, '.github', 'ISSUE_TEMPLATE', 'bug_report.yml');
    const configPath = join(root, '.github', 'ISSUE_TEMPLATE', 'config.yml');
    expect(existsSync(bugPath)).toBe(true);
    expect(existsSync(configPath)).toBe(true);

    const bug = readFileSync(bugPath, 'utf8');
    expect(bug).toContain('id: url');
    expect(bug).toContain('id: steps');
    expect(bug).toContain('id: expected');
  });

  test('PULL_REQUEST_TEMPLATE.md exists and asks for summary and test command', () => {
    const prPath = join(root, '.github', 'PULL_REQUEST_TEMPLATE.md');
    expect(existsSync(prPath)).toBe(true);

    const pr = readFileSync(prPath, 'utf8');
    expect(pr).toContain('Summary');
    expect(pr).toContain('Testing');
    expect(pr).toContain('bun test');
  });
});
