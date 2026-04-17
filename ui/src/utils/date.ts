export const formatBirthday = (birthday: any) => {
  if (!birthday) return '';

  if (birthday instanceof Date) {
    const year = birthday.getFullYear();
    const month = `${birthday.getMonth() + 1}`.padStart(2, '0');
    const day = `${birthday.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const value = String(birthday).trim();
  if (!value) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return value.slice(0, 10);
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = `${parsed.getMonth() + 1}`.padStart(2, '0');
    const day = `${parsed.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return value;
};
