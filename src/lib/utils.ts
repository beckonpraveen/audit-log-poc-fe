export const formatDateTime = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString();
};

export const getErrorMessage = (error: unknown): string => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    if (response?.data && typeof response.data === 'object' && 'message' in response.data) {
      return String((response.data as { message?: unknown }).message);
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong';
};
