import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { ApiError } from '../lib/apiError';

/** A message for each field that is not right. */
export type FormErrors<Values> = { [Field in keyof Values]?: string };

type TextValues<Values> = Record<keyof Values, string>;

interface FormOptions<Values> {
  initialValues: Values;
  /** An empty object means that everything is right. */
  validate: (values: Values) => FormErrors<Values>;
  send: (values: Values) => Promise<void>;
  /** The field that an error code of the API is about, such as { EMAIL_TAKEN: 'email' }. */
  fieldOfCode?: Record<string, keyof Values & string>;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const NO_ERRORS = {};

/**
 * The state of a form with text fields. It is checked before it is sent, and the errors of the API are
 * shown at their fields where possible. The focus goes to the first field with an error.
 */
export function useForm<Values extends TextValues<Values>>({
  initialValues,
  validate,
  send,
  fieldOfCode = {},
}: FormOptions<Values>) {
  type Field = keyof Values & string;

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FormErrors<Values>>(NO_ERRORS);
  const [formError, setFormError] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  // The state only changes with the next render, which is too late for two submits in the same instant.
  const isSendingNow = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const fieldNames = Object.keys(initialValues) as Field[];

  const change = (name: Field, value: string) => {
    const next = { ...values, [name]: value };
    const before = validate(values);
    const after = validate(next);
    const isSolved = (field: Field) => field === name || (before[field] && !after[field]);
    setValues(next);
    setErrors(
      Object.fromEntries(
        fieldNames.filter((field) => !isSolved(field)).map((field) => [field, errors[field]]),
      ) as FormErrors<Values>,
    );
  };

  const showErrors = (found: FormErrors<Values>) => {
    // The message has to be there before the focus moves, or a screen reader does not read it.
    flushSync(() => setErrors(found));
    const first = fieldNames.find((field) => found[field]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const errorsOfAnswer = (error: ApiError): FormErrors<Values> => {
    const found: FormErrors<Values> = {};
    const codeField = fieldOfCode[error.code];
    if (codeField) found[codeField] = error.message;
    for (const { field, message } of error.details) {
      const known = fieldNames.find((name) => name === field);
      if (known) found[known] ??= message;
    }
    return found;
  };

  const submit = async () => {
    if (isSendingNow.current) return;
    setFormError(undefined);

    const found = validate(values);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    isSendingNow.current = true;
    setIsSending(true);
    try {
      await send(values);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      const answered = errorsOfAnswer(error);
      if (Object.keys(answered).length > 0) showErrors(answered);
      else setFormError(error.message);
    } finally {
      isSendingNow.current = false;
      setIsSending(false);
    }
  };

  return {
    values,
    change,
    formError,
    isSending,
    form: {
      ref: formRef,
      noValidate: true, // Our own messages replace those of the browser.
      onSubmit: (event: FormEvent) => {
        event.preventDefault();
        void submit();
      },
    },
    /** The props that connect an Input, Select or Textarea with its value and error. */
    field: (name: Field) => ({
      name,
      value: values[name],
      error: errors[name],
      onChange: (event: ChangeEvent<Control>) => change(name, event.target.value),
    }),
  };
}
