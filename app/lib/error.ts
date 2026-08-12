export const userFriendlyError = (err: unknown): string => {
  if (err instanceof Error) {
    // Specific known errors can be mapped here
    if (err.message.includes('GEMINI_QUOTA'))
      return 'You have reached the AI usage limit. Please upgrade your plan.';
    if (err.message.includes('Resend') || err.message.includes('resend') || err.message.includes('testing emails'))
      return 'Email delivery is currently unavailable. Please try again later.';
  }
  // Generic fallback for unexpected errors
  return 'An unexpected error occurred. Please try again later.';
};
