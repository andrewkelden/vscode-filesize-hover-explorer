const assert = require('node:assert/strict');
const test = require('node:test');
const { formatFileSize } = require('./formatFileSize');

test('formats sizes below one kibibyte as whole bytes', () => {
	assert.equal(formatFileSize(0), '0 B');
	assert.equal(formatFileSize(1), '1 B');
	assert.equal(formatFileSize(1023), '1023 B');
});

test('formats larger sizes with binary units and a localized byte count', () => {
	/** @type {Array<[number, string]>} */
	const cases = [
		[1024, '1.00 KiB'],
		[1536, '1.50 KiB'],
		[10 * 1024, '10.0 KiB'],
		[100 * 1024, '100 KiB'],
		[1024 ** 2, '1.00 MiB'],
		[1024 ** 3, '1.00 GiB'],
		[1024 ** 8, '1.00 YiB'],
	];
	for (const [bytes, expected] of cases) {
		assert.equal(
			formatFileSize(bytes),
			`${expected} (${bytes.toLocaleString()} bytes)`,
		);
	}
});
