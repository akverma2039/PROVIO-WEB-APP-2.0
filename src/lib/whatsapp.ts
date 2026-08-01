export function getWhatsAppUrl(phone: string, message: string): string {
  let cleanNumber = (phone || '').replace(/[^0-9]/g, '');
  // Default to India country code 91 if 10 digits provided
  if (cleanNumber.length === 10) {
    cleanNumber = '91' + cleanNumber;
  }
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}
