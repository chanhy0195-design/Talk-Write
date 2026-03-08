
import { DiffChange } from '../types';

export const generateId = () => Math.random().toString(36).substr(2, 9);

export const downloadTextFile = (title: string, content: string) => {
  const element = document.createElement("a");
  const file = new Blob([content], {type: 'text/plain'});
  element.href = URL.createObjectURL(file);
  element.download = `${title.replace(/\s+/g, '_')}.txt`;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Simple word-based Diff algorithm (Heuristic LCS)
export const computeDiff = (oldText: string, newText: string): DiffChange[] => {
  // Normalize slightly
  const oldWords = oldText.split(/([^\S\r\n]+|\n)/); // Split by whitespace but keep delimiters to preserve formatting roughly
  const newWords = newText.split(/([^\S\r\n]+|\n)/);

  const N = oldWords.length;
  const M = newWords.length;
  
  // LCS Matrix
  const dp = Array(N + 1).fill(0).map(() => Array(M + 1).fill(0));

  for (let i = 1; i <= N; i++) {
    for (let j = 1; j <= M; j++) {
      if (oldWords[i - 1] === newWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack
  const changes: DiffChange[] = [];
  let i = N, j = M;
  
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldWords[i - 1] === newWords[j - 1]) {
      changes.unshift({ type: 'equal', text: oldWords[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      changes.unshift({ type: 'insert', text: newWords[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      changes.unshift({ type: 'delete', text: oldWords[i - 1] });
      i--;
    }
  }

  // Optimize: Merge consecutive changes of same type
  const merged: DiffChange[] = [];
  if (changes.length > 0) {
    let current = changes[0];
    for (let k = 1; k < changes.length; k++) {
      if (changes[k].type === current.type) {
        current.text += changes[k].text;
      } else {
        merged.push(current);
        current = changes[k];
      }
    }
    merged.push(current);
  }

  return merged;
};
