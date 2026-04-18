export function detectPlatform(url) {
  if (url.includes('amazon.in')) {
    return 'amazon';
  }
  if (url.includes('flipkart.com')) {
    return 'flipkart';
  }
  if (url.includes('meesho.com')) {
    return 'meesho';
  }
  if (url.includes('myntra.com')) {
    return 'myntra';
  }
  throw new Error('Unsupported platform. Use Amazon India, Flipkart, Meesho, or Myntra URLs.');
}
