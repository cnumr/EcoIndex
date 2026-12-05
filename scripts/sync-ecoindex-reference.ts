#!/usr/bin/env bun
/**
 * Sync derived files from ecoindex_reference:
 *   - src/styles/0_grade-colors.css
 *
 * Usage:
 *   bun run reference:sync
 *   bun run reference:check
 *
 * Source (first match):
 *   1. ECOINDEX_REFERENCE_PATH env (local JSON file)
 *   2. ecoindex_reference.json
 *
 */
import references from 'ecoindex_reference' with { type: 'json' };
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GRADE_CSS = join(ROOT, 'src/styles/0_grade-colors.css');

function loadReference(): typeof references {
	const localPath = process.env.ECOINDEX_REFERENCE_PATH;
	if (localPath) {
		return JSON.parse(readFileSync(localPath, 'utf-8'));
	}

	return references;
}

function normalizeHex(color: string): string {
	const hex = color.trim();
	if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
		throw new Error(`Invalid grade color "${color}" (expected #RRGGBB)`);
	}
	return hex.toUpperCase();
}

function generateGradeCss(grades: typeof references.grades): string {
	const ordered = [...grades].sort((a, b) => b.value - a.value);
	const expected = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
	const letters = ordered.map((g) => g.grade);
	if (letters.join('') !== expected.join('')) {
		throw new Error(
			`Unexpected grades order/set: ${letters.join(', ')} (expected ${expected.join(', ')})`,
		);
	}

	const lines = ordered.map((g) => `\t--color-grade-${g.grade}: ${normalizeHex(g.color)};`);

	return `/**
 * EcoIndex grade colors — GENERATED FILE, do not edit by hand.
 * Source: ecoindex_reference (grades[].color)
 * Regenerate: bun run reference:sync
 */

:root {
${lines.join('\n')}
}
`;
}

function checkFile(expectedPath: string, actualContent: string): boolean {
	const current = readFileSync(expectedPath, 'utf-8');
	if (current === actualContent) {
		console.log(`✓ ${expectedPath} is up to date.`);
		return true;
	}
	console.error(`❌ ${expectedPath} is out of sync with ecoindex_reference.`);
	return false;
}

function main() {
	const check = process.argv.includes('--check');
	const reference = loadReference();
	const gradesCSS = generateGradeCss(reference.grades);

	if (check) {
		if (!checkFile(GRADE_CSS, gradesCSS)) {
			console.error('   Run: bun run reference:sync');
			console.error('   Then commit the updated files.');
			process.exit(1);
		}
		return;
	}

	writeFileSync(GRADE_CSS, gradesCSS);
	console.log(`Wrote ${GRADE_CSS}`);
	for (const g of [...reference.grades].sort((a, b) => b.value - a.value)) {
		console.log(`  ${g.grade}: ${normalizeHex(g.color)}`);
	}
}

try {
	main();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
}
