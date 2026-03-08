
export enum AppMode {
  LANDING = 'LANDING',
  RECORDING = 'RECORDING',
  EDITOR = 'EDITOR'
}

export enum RecordType {
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  UPLOAD = 'UPLOAD'
}

export interface Draft {
  id: string;
  title: string;
  content: string;
  createdAt: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface DanmakuItem {
  id: string;
  text: string;
  top: number; // Percentage
  color: string;
}

export interface DiffChange {
  type: 'equal' | 'insert' | 'delete';
  text: string;
}
