export const Platform = {
  OS: 'web',
  select: (obj: Record<string, unknown>) => obj.web || obj.default,
};

export const Alert = {
  alert: () => {},
};

export const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T) => styles,
};

export default {
  Platform,
  Alert,
  StyleSheet,
};
