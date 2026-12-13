const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'];
const byteFormatter = new Intl.NumberFormat();

/** @param {number} bytes */
function formatFileSize(bytes) {
	if (bytes < 1024) {
		return `${bytes} B`;
	}

	let size = bytes;
	let unitIndex = 0;

	while (size >= 1024 && unitIndex < units.length - 1) {
		size /= 1024;
		unitIndex++;
	}

	const decimals = size >= 100 ? 0 : size >= 10 ? 1 : 2;
	return `${size.toFixed(decimals)} ${units[unitIndex]} (${byteFormatter.format(bytes)} bytes)`;
}

module.exports = { formatFileSize };
