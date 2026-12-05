export const colors = {
  dark: {
    background: '#111827',
    card: '#1A2232',
    text: '#F3F4F6',
    textSecondary: '#9CA3AF',
    border: '#2B3547',
    primary: '#3B82F6',
    primarySoft: '#1E3A5F',
    success: '#34A46A',
    warning: '#D49A3A',
    danger: '#D95C5C',
  },
  light: {
    background: '#F6F7F9',
    card: '#FFFFFF',
    text: '#1F2937',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    primary: '#2F6FDB',
    primarySoft: '#E8F0FB',
    success: '#2E8B5E',
    warning: '#C78A2D',
    danger: '#D45A5A',
  },
} as const;

export type AppColors = typeof colors.light;
