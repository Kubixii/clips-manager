export type TimelineMarkerType = 'start' | 'end' | 'playback';

export enum InputType {
  TEXT = 'text',
  NUMBER = 'number',
}

export interface InputTypeSchema {
  type: InputType;
  label: string;
  controlName: string;
}

export enum EditorModeType {
  TRIM = 'trim',
  COMPRESS = 'compress',
}

export interface EditorModeSelectorType {
  type: EditorModeType;
  label: string;
}

export const editorModeTypeSelector: EditorModeSelectorType[] = [
  {
    type: EditorModeType.TRIM,
    label: 'TRIM',
  },
  {
    type: EditorModeType.COMPRESS,
    label: 'COMPRESS',
  },
];

export type EditorModeConfigSchema = Record<EditorModeType, InputTypeSchema[]>;

export enum FormControlNames {
  NAME = 'name',
  START_AT = 'startAt',
  END_AT = 'endAt',
  TARGET_MAX_SIZE = 'targetMaxSize',
}

export const EditorModesConfig: EditorModeConfigSchema = {
  [EditorModeType.TRIM]: [
    {
      type: InputType.TEXT,
      label: 'Name',
      controlName: FormControlNames.NAME,
    },
    {
      type: InputType.NUMBER,
      label: 'Start at',
      controlName: FormControlNames.START_AT,
    },
    {
      type: InputType.NUMBER,
      label: 'End at',
      controlName: FormControlNames.END_AT,
    },
  ],
  [EditorModeType.COMPRESS]: [
    {
      type: InputType.TEXT,
      label: 'Name',
      controlName: FormControlNames.NAME,
    },
    {
      type: InputType.NUMBER,
      label: 'Target max size (in MB)',
      controlName: FormControlNames.TARGET_MAX_SIZE,
    },
  ],
};
