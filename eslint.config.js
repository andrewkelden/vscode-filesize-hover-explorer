const globals = require('globals');

module.exports = [
	{
		languageOptions: {
			sourceType: 'commonjs',
			globals: globals.node,
		},
		rules: {
			'no-const-assign': 'warn',
			'no-this-before-super': 'warn',
			'no-undef': 'warn',
			'no-unreachable': 'warn',
			'no-unused-vars': 'warn',
			'constructor-super': 'warn',
			'valid-typeof': 'warn',
		},
	},
];
