import { IInputValue } from '@/types';
import { AxiosError, isAxiosError } from 'axios';
import { FirebaseError } from 'firebase/app';

import { mapAPIStatusCodeToMessage, mapAxiosCodeToMessage, mapFirebaseErrorToMessage } from '@/lib/utils/maps';

import { showErrorToast } from '@/components/common/ErrorToast';

import { strings } from '@/constants/strings';

interface ZodLikeError extends Error {
  issues: Array<{ path: Array<PropertyKey>; message: string }>;
}

const isZodError = (err: unknown): err is ZodLikeError => {
  return err instanceof Error && err.name === 'ZodError' && Array.isArray((err as { issues?: unknown }).issues);
};

const handleZodErrors = (
  err: ZodLikeError,
  setFormState: React.Dispatch<React.SetStateAction<{ [key: string]: IInputValue }>>
) => {
  err.issues.forEach(error => {
    const field = error.path[0];
    if (field === undefined) return;
    const message = error.message;
    setFormState(prev => ({
      ...prev,
      [String(field)]: { ...prev[String(field)], error: message },
    }));
  });
};

const handleFirebaseError = (err: FirebaseError, title: string) => {
  const message = mapFirebaseErrorToMessage(err.code);
  showErrorToast(title, message);
};

export const handleErrors = (
  err: unknown,
  title: string,
  setFormState?: React.Dispatch<React.SetStateAction<{ [key: string]: IInputValue }>>
) => {
  if (isZodError(err)) {
    if (!setFormState) return;
    handleZodErrors(err, setFormState);
  } else if (err instanceof FirebaseError) {
    handleFirebaseError(err, title);
  } else if (err instanceof Error) {
    showErrorToast(title, err.message);
  } else {
    console.log(strings.apiError.genericMessage, err);
  }
};

export const handleAPIErrors = (error: unknown) => {
  if (!isAxiosError(error) || typeof window === 'undefined') {
    return;
  }

  const response = error.response;
  if (!response) {
    showErrorToast(strings.apiError.requestError, mapAxiosCodeToMessage(error.code));
  } else {
    showErrorToast(strings.apiError.requestFailError, mapAPIStatusCodeToMessage(response.status, response.data?.error));
  }
};

export const getErrorMessage = (error: unknown) => {
  if (error instanceof AxiosError) {
    return `[API_ERROR] ${error.code} status: ${error.response?.status} message: ${error.response?.data?.error}`;
  } else if (error instanceof Error) {
    return `[ERROR] ${error.name} message: ${error.message}`;
  } else {
    return `[UNKNOWN] ${error}`;
  }
};
